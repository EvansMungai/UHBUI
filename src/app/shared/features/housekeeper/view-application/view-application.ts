import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, effect, ElementRef, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { form, FormField, FormRoot, required, schema, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { ApplicationData, ApplicationUpdateRequest } from '../../../../core/models/application';
import { StudentData } from '../../../../core/models/student';
import { HostelData } from '../../../../core/models/hostel';
import { environment } from '../../../../../environments/environment';
import { Application } from '../../../../core/services/application';
import { ToastService } from '../../../../core/services/toast';
import { isNotFoundError, loadErrorMessage, REQUEST_TIMEOUT_MS, statusKey, statusStyle } from '../../../../core/utils/application-status';
import { hostelsForGender } from '../../../../core/utils/hostels';
import { needsAssessment } from '../../../../core/utils/needs-assessment';
import { queue } from '../../../../core/utils/review-queue';

@Component({
  imports: [FormField, FormRoot, RouterLink],
  selector: 'app-view-application',
  styleUrl: './view-application.css',
  templateUrl: './view-application.html',
})
export class ViewApplication {
  private toastService = inject(ToastService);
  private applicationService = inject(Application);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  id = input.required<number>();
  saving = signal(false);
  // Survives the move to the next application, so the reviewer can see what was just recorded.
  saved = signal('');

  readonly statusKey = statusKey;
  readonly statusStyle = statusStyle;
  readonly answers = needsAssessment;
  readonly errorMessage = loadErrorMessage;
  readonly isNotFoundError = isNotFoundError;

  applicationResource = httpResource<ApplicationData>(() => ({ url: `${environment.apiUrl}/application/${this.id()}`, timeout: REQUEST_TIMEOUT_MS }));
  // value() throws while a resource is in error, so it is only read through hasValue().
  application = computed(() => this.applicationResource.hasValue() ? this.applicationResource.value() : undefined);

  private regNo = computed(() => this.application()?.registrationNo);
  studentResource = httpResource<StudentData>(() => this.regNo()
    ? { url: `${environment.apiUrl}/student`, params: { id: this.regNo()! }, timeout: REQUEST_TIMEOUT_MS }
    : undefined);
  student = computed(() => this.studentResource.hasValue() ? this.studentResource.value() : undefined);
  studentName = computed(() => {
    const s = this.student();
    return s ? [s.firstName, s.secondName, s.surname].filter(Boolean).join(' ') : '';
  });

  hostelResource = httpResource<HostelData[]>(() => ({ url: `${environment.apiUrl}/hostels`, timeout: REQUEST_TIMEOUT_MS }));
  // Nothing is offered until the applicant's gender is known.
  hostels = computed(() => this.student()?.gender && this.hostelResource.hasValue()
    ? hostelsForGender(this.hostelResource.value() ?? [], this.student()!.gender)
    : []);

  private preference = computed(() => this.application()?.preferredHostel ?? '');
  decision = linkedSignal<{ id: number; preference: string }, ApplicationUpdateRequest>({
    source: () => ({ id: this.id(), preference: this.preference() }),
    computation: ({ preference }) => ({ status: '', preferredHostel: preference }),
  });
  // Any change to the choice withdraws the confirmation and the last error.
  confirming = linkedSignal({ source: () => this.choiceKey(), computation: () => false });
  saveError = linkedSignal({ source: () => this.choiceKey(), computation: () => '' });

  decisionForm = form(this.decision, schema<ApplicationUpdateRequest>(path => {
    required(path.status, { message: 'Choose accept or reject' });
    validate(path.preferredHostel, ({ value, valueOf }) =>
      valueOf(path.status) === 'Accepted' && !this.hostels().some(h => h.hostelName === value())
        ? { kind: 'hostel', message: 'Choose a hostel' }
        : undefined);
  }), {
    submission: { action: async () => this.confirming.set(true) }
  });

  private confirmButton = viewChild<ElementRef<HTMLButtonElement>>('confirm');
  private heading = viewChild<ElementRef<HTMLElement>>('heading');

  constructor() {
    effect(() => this.confirmButton()?.nativeElement.focus());
    effect(() => { this.id(); untracked(() => this.decisionForm().reset()); });
    effect(() => { if (this.saved()) this.heading()?.nativeElement.focus(); });
  }

  async confirm() {
    const application = this.application();
    if (!application || this.saving()) return;
    const { status, preferredHostel } = this.decision();
    // The API stores whatever is sent, so anything but an acceptance sends the student's own choice back.
    const data = { status, preferredHostel: status === 'Accepted' ? preferredHostel : application.preferredHostel };
    const id = Number(this.id());

    this.saving.set(true);
    this.saveError.set('');
    try {
      await firstValueFrom(this.applicationService.reviewApplication(id, data).pipe(timeout(REQUEST_TIMEOUT_MS)));
    } catch (error) {
      this.saveError.set(`We could not confirm the decision was saved. ${loadErrorMessage(error)}`);
      this.saving.set(false);
      return;
    }

    const message = `Application from ${application.registrationNo} ${status.toLowerCase()}.`;
    const next = await this.nextPending(id);
    this.saving.set(false);
    if (next) {
      this.saved.set(`${message} Showing the next pending application.`);
      this.router.navigate(['/uhb/housekeeper/view-application', next], { queryParamsHandling: 'preserve' });
    } else {
      this.toastService.add({ severity: 'success', summary: message, life: 6000 });
      this.router.navigate(['/uhb/housekeeper'], { queryParamsHandling: 'preserve' });
    }
  }

  // The next one in the queue the reviewer is working through, with their filters.
  private async nextPending(current: number): Promise<number | undefined> {
    const { q, hostel, period } = this.route.snapshot.queryParams;
    try {
      const all = await firstValueFrom(this.http.get<ApplicationData[]>(`${environment.apiUrl}/applications`).pipe(timeout(REQUEST_TIMEOUT_MS)));
      const waiting = queue(all, 'pending', { q, hostel, period }).filter(a => a.applicationNo !== current);
      return (waiting.find(a => (a.applicationNo ?? 0) > current) ?? waiting[0])?.applicationNo;
    } catch {
      return undefined;
    }
  }

  private choiceKey() {
    const { status, preferredHostel } = this.decision();
    return `${this.id()}|${status}|${preferredHostel}`;
  }
}
