import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { form, FormField, FormRoot, required, schema, validate, readonly, disabled } from '@angular/forms/signals';
import { firstValueFrom, Observable, timeout } from 'rxjs';
import { ApplicationData } from '../../../../core/models/application';
import { HostelData, RoomData } from '../../../../core/models/hostel';
import { environment } from '../../../../../environments/environment';
import { Resources } from '../../../../core/services/resources';
import { isNotFoundError, loadErrorMessage, REQUEST_TIMEOUT_MS } from '../../../../core/utils/application-status';
import { HostelSummary, sameName, summarise } from '../../../../core/utils/resources';
import { StatusBadge } from '../../../components/status-badge/status-badge';

const ROOMS_SHOWN = 60;
const get = (path: string) => ({ url: `${environment.apiUrl}/${path}`, timeout: REQUEST_TIMEOUT_MS });

interface HostelDraft { hostelNo: string; hostelName: string; capacity: number | null; type: string; }
const NEW_HOSTEL: HostelDraft = { hostelNo: '', hostelName: '', capacity: null, type: '' };

@Component({
  imports: [FormField, FormRoot, NgTemplateOutlet, StatusBadge],
  selector: 'app-admin-dashboard',
  styleUrl: './admin-dashboard.css',
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {
  private resources = inject(Resources);
  private http = inject(HttpClient);

  hostelResource = httpResource<HostelData[]>(() => get('hostels'));
  roomResource = httpResource<RoomData[]>(() => get('rooms'));
  applicationResource = httpResource<ApplicationData[]>(() => get('applications'));

  // value() throws while a resource is in error. A 404 is how the API says "none yet".
  private hostels = computed(() => this.hostelResource.hasValue() ? this.hostelResource.value() ?? [] : []);
  private rooms = computed(() => this.roomResource.hasValue() ? this.roomResource.value() ?? [] : []);
  private applications = computed(() => this.applicationResource.hasValue() ? this.applicationResource.value() ?? [] : []);

  // Only the first load replaces the page, so reloading after a save keeps everything open.
  loading = computed(() => (this.hostelResource.isLoading() && !this.hostelResource.hasValue())
    || (this.roomResource.isLoading() && !this.roomResource.hasValue())
    || (this.applicationResource.isLoading() && !this.applicationResource.hasValue()));
  failure = computed(() => this.realError(this.hostelResource.error()) ?? this.realError(this.roomResource.error()));
  // Without applications there is no telling what a change would break, so changes wait.
  usageUnknown = computed(() => !!this.realError(this.applicationResource.error()));

  summaries = computed(() => summarise(this.hostels(), this.rooms(), this.applications()));
  totals = computed(() => this.summaries().reduce(
    (t, s) => ({ rooms: t.rooms + s.rooms.length, capacity: t.capacity + s.capacity, held: t.held + s.held }),
    { rooms: 0, capacity: 0, held: 0 }));
  orphans = computed(() => this.rooms().filter(r => !this.hostels().some(h => h.hostelNo === r.hostelNo)));

  query = signal('');
  visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.summaries().flatMap(summary => {
      const { hostelName, hostelNo } = summary.hostel;
      const byHostel = !q || [hostelName, hostelNo].some(v => v?.toLowerCase().includes(q));
      const matches = q && !byHostel ? summary.rooms.filter(r => r.roomNo.toLowerCase().includes(q)) : summary.rooms;
      return byHostel || matches.length ? [{ ...summary, matches, matched: !!q && !byHostel }] : [];
    });
  });

  // What is open. One thing at a time.
  editing = signal<'new' | string | null>(null);
  open = signal('');
  moving = signal('');
  deleting = signal('');
  showAll = linkedSignal({ source: () => this.open(), computation: () => false });
  saving = signal(false);
  message = signal('');
  error = signal('');

  draft = signal<HostelDraft>(NEW_HOSTEL);
  private edited = computed(() => this.summaries().find(s => s.hostel.hostelNo === this.editing()));
  // Applications refer to the hostel by name and were matched to it by gender.
  locked = computed(() => !!this.edited() && (this.edited()!.named > 0 || this.edited()!.held > 0 || this.usageUnknown()));

  hostelForm = form(this.draft, schema<HostelDraft>(path => {
    required(path.hostelNo, { message: 'Enter the hostel code' });
    readonly(path.hostelNo, () => this.editing() !== 'new');
    readonly(path.hostelName, () => this.locked());
    disabled(path.type, () => this.locked());
    validate(path.hostelNo, ({ value }) => {
      const code = value().trim();
      if (code.includes('/')) return { kind: 'slash', message: 'The code cannot contain "/"' };
      if (code.length > 30) return { kind: 'long', message: 'Use 30 characters or fewer' };
      return this.editing() === 'new' && this.hostels().some(h => sameName(h.hostelNo, code))
        ? { kind: 'taken', message: 'Another hostel has this code' } : undefined;
    });
    required(path.hostelName, { message: 'Enter the hostel name' });
    validate(path.hostelName, ({ value }) => {
      if (value().length > 30) return { kind: 'long', message: 'Use 30 characters or fewer' };
      return this.hostels().some(h => h.hostelNo !== this.editing() && sameName(h.hostelName, value()))
        ? { kind: 'taken', message: 'Another hostel has this name' } : undefined;
    });
    required(path.capacity, { message: 'Enter how many rooms the hostel has' });
    validate(path.capacity, ({ value }) => {
      const rooms = value();
      if (rooms === null) return undefined;
      if (!Number.isInteger(rooms) || rooms < 1 || rooms > 100000) return { kind: 'whole', message: 'Enter a whole number above 0' };
      const added = this.edited()?.rooms.length ?? 0;
      return rooms < added ? { kind: 'below', message: `${added} rooms are already registered` } : undefined;
    });
    required(path.type, { message: 'Choose male or female' });
  }), { submission: { action: async () => this.saveHostel() } });

  roomDraft = signal({ roomNo: '' });
  roomForm = form(this.roomDraft, schema<{ roomNo: string }>(path => {
    required(path.roomNo, { message: 'Enter the room number' });
    validate(path.roomNo, ({ value }) => {
      const roomNo = value().trim();
      if (roomNo.includes('/')) return { kind: 'slash', message: 'The room number cannot contain "/"' };
      if (roomNo.length > 30) return { kind: 'long', message: 'Use 30 characters or fewer' };
      return this.rooms().some(r => sameName(r.roomNo, roomNo))
        ? { kind: 'taken', message: 'This room number is already registered' } : undefined;
    });
  }), { submission: { action: async () => this.addRoom() } });

  readonly roomsShown = ROOMS_SHOWN;
  readonly errorMessage = loadErrorMessage;

  editHostel(summary?: HostelSummary) {
    const hostel = summary?.hostel;
    this.editing.set(hostel?.hostelNo ?? 'new');
    this.draft.set(hostel
      ? { hostelNo: hostel.hostelNo, hostelName: hostel.hostelName, capacity: summary!.capacity || null, type: hostel.type }
      : NEW_HOSTEL);
    this.hostelForm().reset();
    this.clear();
  }

  toggle(hostelNo: string) {
    this.open.set(this.open() === hostelNo ? '' : hostelNo);
    this.roomDraft.set({ roomNo: '' });
    this.roomForm().reset();
    this.moving.set('');
    this.clear();
  }

  ask(key: string) {
    this.deleting.set(key);
    this.moving.set('');
    this.clear();
  }

  isHeld(room: RoomData): boolean {
    return this.applications().some(a => a.roomNo === room.roomNo);
  }

  // Why something cannot be removed, or an empty string when it can.
  hostelBlocker(summary: HostelSummary): string {
    if (this.usageUnknown()) return 'Applications could not be loaded, so it is not safe to delete.';
    if (summary.hostel.hostelNo.includes('/')) return 'The "/" in its code means it cannot be deleted here.';
    if (summary.rooms.length) return `Delete or move its ${summary.rooms.length} rooms first.`;
    return summary.named ? `${summary.named} applications name this hostel.` : '';
  }

  roomBlocker(room: RoomData): string {
    if (this.usageUnknown()) return 'Applications could not be loaded.';
    if (room.roomNo.includes('/')) return 'The "/" in its number means it cannot be changed here.';
    return this.isHeld(room) ? 'A student application holds this room.' : '';
  }

  destinations(room: RoomData): HostelSummary[] {
    return this.summaries().filter(s => s.hostel.hostelNo !== room.hostelNo && s.rooms.length < s.capacity);
  }

  async moveRoom(room: RoomData, hostelNo: string) {
    if (!hostelNo) return;
    await this.save(this.resources.moveRoom({ roomNo: room.roomNo, hostelNo }), `Room ${room.roomNo} moved.`,
      () => this.moving.set(''), () => this.stillFree(room.roomNo));
  }

  async deleteRoom(room: RoomData) {
    await this.save(this.resources.removeRoom(room.roomNo), `Room ${room.roomNo} deleted.`,
      () => this.deleting.set(''), () => this.stillFree(room.roomNo));
  }

  async deleteHostel(summary: HostelSummary) {
    await this.save(this.resources.removeHostel(summary.hostel.hostelNo), `${summary.hostel.hostelName} deleted.`,
      () => this.deleting.set(''));
  }

  reload() {
    this.hostelResource.reload();
    this.roomResource.reload();
    this.applicationResource.reload();
  }

  private async saveHostel() {
    const draft = this.draft();
    const isNew = this.editing() === 'new';
    const data = {
      hostelNo: draft.hostelNo.trim(), hostelName: draft.hostelName.trim(),
      capacity: draft.capacity!, type: draft.type as HostelData['type'],
    };
    await this.save(isNew ? this.resources.createHostel(data) : this.resources.updateHostel(data),
      `${data.hostelName} ${isNew ? 'added' : 'updated'}.`, () => this.editing.set(null));
  }

  private async addRoom() {
    const roomNo = this.roomDraft().roomNo.trim();
    // The form stays open and empty, ready for the next room.
    await this.save(this.resources.createRoom({ roomNo, hostelNo: this.open() }), `Room ${roomNo} added.`, () => {
      this.roomDraft.set({ roomNo: '' });
      this.roomForm().reset();
    });
  }

  // Looks again just before changing a room, in case it was given to a student meanwhile.
  private async stillFree(roomNo: string): Promise<string> {
    try {
      const all = await firstValueFrom(this.http.get<ApplicationData[]>(`${environment.apiUrl}/applications`).pipe(timeout(REQUEST_TIMEOUT_MS)));
      return all.some(a => a.roomNo === roomNo) ? `Room ${roomNo} has just been given to a student.` : '';
    } catch (error) {
      return isNotFoundError(error) ? '' : `We could not check the room. ${loadErrorMessage(error)}`;
    }
  }

  private async save(request: Observable<string>, done: string, after: () => void, check?: () => Promise<string>) {
    if (this.saving()) return;
    this.saving.set(true);
    this.clear();
    try {
      const problem = await check?.();
      if (problem) {
        this.error.set(problem);
        this.applicationResource.reload();
        return;
      }
      await firstValueFrom(request);
      this.message.set(done);
      after();
      this.reload();
    } catch (error) {
      this.error.set(`We could not confirm the change was saved. ${loadErrorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  private clear() {
    this.message.set('');
    this.error.set('');
  }

  private realError(error: Error | undefined) {
    return error && !isNotFoundError(error) ? error : undefined;
  }
}
