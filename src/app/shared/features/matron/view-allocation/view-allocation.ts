import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, effect, ElementRef, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { form, FormField, FormRoot, schema, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { AllocateRoomRequest, ApplicationData } from '../../../../core/models/application';
import { StudentData } from '../../../../core/models/student';
import { HostelData, RoomData } from '../../../../core/models/hostel';
import { environment } from '../../../../../environments/environment';
import { Application } from '../../../../core/services/application';
import { ToastService } from '../../../../core/services/toast';
import { isNotFoundError, loadErrorMessage, REQUEST_TIMEOUT_MS, statusKey } from '../../../../core/utils/application-status';
import { allocationQueue, roomHolders } from '../../../../core/utils/allocations';
import { hostelsForGender } from '../../../../core/utils/hostels';
import { needsAssessment } from '../../../../core/utils/needs-assessment';
import { StatusBadge } from '../../../components/status-badge/status-badge';

const get = (path: string) => ({ url: `${environment.apiUrl}/${path}`, timeout: REQUEST_TIMEOUT_MS });

@Component({
  imports: [FormField, FormRoot, RouterLink, StatusBadge],
  selector: 'app-view-allocation',
  styleUrl: './view-allocation.css',
  templateUrl: './view-allocation.html',
})
export class ViewAllocation {
  private applicationService = inject(Application);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  id = input.required<number>();
  saving = signal(false);
  // Survives the move to the next student, so the matron can see what was just recorded.
  saved = signal('');

  readonly errorMessage = loadErrorMessage;
  readonly isNotFoundError = isNotFoundError;
  // The matron needs what affects placement, not the student's finances.
  readonly placementAnswers = (a: ApplicationData) => needsAssessment(a).slice(0, 2);

  applicationResource = httpResource<ApplicationData>(() => get(`application/${this.id()}`));
  // value() throws while a resource is in error, so it is only read through hasValue().
  application = computed(() => this.applicationResource.hasValue() ? this.applicationResource.value() : undefined);

  private regNo = computed(() => this.application()?.registrationNo);
  studentResource = httpResource<StudentData>(() => this.regNo()
    ? { ...get('student'), params: { id: this.regNo()! } }
    : undefined);
  student = computed(() => this.studentResource.hasValue() ? this.studentResource.value() : undefined);
  studentName = computed(() => {
    const s = this.student();
    return s ? [s.firstName, s.secondName, s.surname].filter(Boolean).join(' ') : '';
  });

  hostelResource = httpResource<HostelData[]>(() => get('hostels'));
  roomResource = httpResource<RoomData[]>(() => get('rooms'));
  // Reading the id makes occupancy load afresh for every student.
  assignedResource = httpResource<ApplicationData[]>(() => { this.id(); return get('assigned-applications'); });
  private assigned = computed(() => this.assignedResource.hasValue() ? this.assignedResource.value() ?? [] : []);

  loadingRooms = computed(() => this.studentResource.isLoading() || this.hostelResource.isLoading()
    || this.roomResource.isLoading() || this.assignedResource.isLoading());
  // Without knowing who is where, no room can safely be offered. "Nobody yet" arrives as a 404.
  occupancyError = computed(() => {
    const error = this.assignedResource.error();
    return error && !isNotFoundError(error) ? error : undefined;
  });

  private hostel = computed(() => this.hostelResource.hasValue()
    ? this.hostelResource.value()?.find(h => h.hostelName === this.application()?.preferredHostel)
    : undefined);

  // Why no room can be given, when that is the case.
  blocked = computed(() => {
    const application = this.application();
    if (!application) return '';
    if (statusKey(application) !== 'accepted') return 'Only accepted applications can be given a room.';
    const hostel = this.hostel();
    if (!hostel) return `There is no hostel called "${application.preferredHostel}". Ask the housekeeper to choose one.`;
    const gender = this.student()?.gender;
    if (!gender) return "The student's gender is not recorded, so a room cannot be chosen.";
    if (!hostelsForGender([hostel], gender).length) {
      return `${hostel.hostelName} is a ${hostel.type.toLowerCase()} and this student is ${gender.toLowerCase()}. Ask the housekeeper to change the hostel.`;
    }
    return '';
  });

  private hostelRooms = computed(() => this.roomResource.hasValue()
    ? (this.roomResource.value() ?? []).filter(r => r.hostelNo === this.hostel()?.hostelNo)
    : []);
  private otherRooms = computed(() => this.hostelRooms().filter(r => r.roomNo !== this.application()?.roomNo));
  freeRooms = computed(() => {
    const application = this.application();
    return application
      ? this.otherRooms()
        .filter(r => !roomHolders(this.assigned(), r.roomNo, application.applicationPeriod, Number(this.id())).length)
        .sort((a, b) => a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true }))
      : [];
  });
  takenCount = computed(() => this.otherRooms().length - this.freeRooms().length);
  sharedWith = computed(() => {
    const application = this.application();
    return application?.roomNo
      ? roomHolders(this.assigned(), application.roomNo, application.applicationPeriod, Number(this.id()))
      : [];
  });

  selection = linkedSignal<number, AllocateRoomRequest>({ source: () => Number(this.id()), computation: () => ({ roomNo: '' }) });
  // Any change to the choice withdraws the confirmation and the last error.
  confirming = linkedSignal({ source: () => `${this.id()}|${this.selection().roomNo}`, computation: () => false });
  saveError = linkedSignal({ source: () => `${this.id()}|${this.selection().roomNo}`, computation: () => '' });

  roomForm = form(this.selection, schema<AllocateRoomRequest>(path => {
    validate(path.roomNo, ({ value }) => this.freeRooms().some(r => r.roomNo === value())
      ? undefined
      : { kind: 'room', message: 'Choose a room' });
  }), {
    submission: { action: async () => this.confirming.set(true) }
  });

  private confirmButton = viewChild<ElementRef<HTMLButtonElement>>('confirm');
  private heading = viewChild<ElementRef<HTMLElement>>('heading');

  constructor() {
    effect(() => this.confirmButton()?.nativeElement.focus());
    effect(() => { this.id(); untracked(() => this.roomForm().reset()); });
    effect(() => { if (this.saved()) this.heading()?.nativeElement.focus(); });
  }

  async confirm() {
    const application = this.application();
    if (!application || this.saving()) return;
    const { roomNo } = this.selection();
    const id = Number(this.id());

    this.saving.set(true);
    this.saveError.set('');
    try {
      // Look again just before saving, in case someone else took the room while this page was open.
      if (roomHolders(await this.currentAssigned(), roomNo, application.applicationPeriod, id).length) {
        this.saveError.set(`Room ${roomNo} has just been given to another student. Choose a different room.`);
        this.confirming.set(false);
        this.assignedResource.reload();
        this.saving.set(false);
        return;
      }
      await firstValueFrom(this.applicationService.allocateRoomToApplicant(id, { roomNo }).pipe(timeout(REQUEST_TIMEOUT_MS)));
    } catch (error) {
      this.saveError.set(`We could not confirm the room was saved. ${loadErrorMessage(error)}`);
      this.saving.set(false);
      return;
    }

    const message = `Room ${roomNo} allocated to ${this.studentName() || application.registrationNo}.`;
    const next = await this.nextWaiting(id);
    this.saving.set(false);
    if (next) {
      this.saved.set(`${message} Showing the next student without a room.`);
      this.router.navigate(['/uhb/matron/view-allocation', next], { queryParamsHandling: 'preserve' });
    } else {
      this.toastService.add({ severity: 'success', summary: message, life: 6000 });
      this.router.navigate(['/uhb/matron'], { queryParamsHandling: 'preserve' });
    }
  }

  private async currentAssigned(): Promise<ApplicationData[]> {
    try {
      return await this.fetch('assigned-applications');
    } catch (error) {
      if (isNotFoundError(error)) return [];
      throw error;
    }
  }

  // The next one in the list the matron is working through, with their filters.
  private async nextWaiting(current: number): Promise<number | undefined> {
    const { q, hostel, period } = this.route.snapshot.queryParams;
    try {
      const waiting = allocationQueue(await this.fetch('accepted-applications'), 'waiting', { q, hostel, period })
        .filter(a => a.applicationNo !== current);
      return (waiting.find(a => (a.applicationNo ?? 0) > current) ?? waiting[0])?.applicationNo;
    } catch {
      return undefined;
    }
  }

  private fetch(path: string) {
    return firstValueFrom(this.http.get<ApplicationData[]>(`${environment.apiUrl}/${path}`).pipe(timeout(REQUEST_TIMEOUT_MS)));
  }
}
