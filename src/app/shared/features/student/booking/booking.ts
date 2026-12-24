import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApplicationData } from '../../../../core/models/application';
import { form, required, schema, hidden, maxLength, pattern, validate, readonly, FormRoot, FormField } from '@angular/forms/signals';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { HostelData } from '../../../../core/models/hostel';
import { StudentData } from '../../../../core/models/student';
import { environment } from '../../../../../environments/environment';
import { Application } from '../../../../core/services/application';
import { AuthService } from '../../../../core/services/auth';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../../../core/services/toast';
import { extractErrorMessage } from '../../../../core/utils/ErrorHandling';
import { Router } from '@angular/router';
import { hostelsForGender } from '../../../../core/utils/hostels';

const REQUEST_TIMEOUT_MS = 60_000;

// Column sizes in the API's ApplicationConfiguration. Longer values are rejected or cut off.
const LIMITS = {
  registrationNo: 30, applicationPeriod: 30, disabilityDetails: 30, accommodationPeriod: 30, sponsor: 30,
  helbAmount: 15, bursaryAmount: 15, workStudyPeriod: 10, specialExamPeriod: 10, reasonsForConsideration: 50,
};

const EMPTY_APPLICATION: ApplicationData = {
  applicationPeriod: '', registrationNo: '', preferredHostel: '', status: '', roomNo: '',
  disability: 'No', disabilityDetails: '', accommodatedBefore: 'No', accommodationPeriod: '',
  isSponsored: 'No', sponsor: '', receivesHelb: 'No', helbAmount: '', receivedBursary: 'No', bursaryAmount: '',
  workStudyBenefitsBefore: 'No', workStudyPeriod: '', specialExamsOnFinancialGrounds: 'No', specialExamPeriod: '',
  reasonsForConsideration: '',
};

// Each follow-up only counts while its question is answered "Yes".
const FOLLOW_UPS = [
  ['disability', 'disabilityDetails'],
  ['accommodatedBefore', 'accommodationPeriod'],
  ['isSponsored', 'sponsor'],
  ['receivesHelb', 'helbAmount'],
  ['receivedBursary', 'bursaryAmount'],
  ['workStudyBenefitsBefore', 'workStudyPeriod'],
  ['specialExamsOnFinancialGrounds', 'specialExamPeriod'],
] as const;

const samePeriod = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

@Component({
  imports: [FormRoot, FormField, NgTemplateOutlet, RouterLink],
  selector: 'app-booking',
  styleUrl: './booking.css',
  templateUrl: './booking.html',
})
export class Booking {
  private applicationService = inject(Application);
  private toastService = inject(ToastService);
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly limits = LIMITS;
  private readonly regNo = this.authService.getUser()?.regNo ?? '';
  // Per tab, and removed on logout: the answers include disability and financial details.
  private readonly draftKey = `booking-draft:${this.regNo || this.authService.getUser()?.userName}`;
  private readonly draft = this.readDraft();
  private submitted = false;

  loading = signal(false);
  submitError = signal('');
  showSummary = signal(false);
  draftRestored = signal(!!this.draft);
  private summary = viewChild<ElementRef<HTMLElement>>('summary');

  hostelResource = httpResource<HostelData[]>(() => ({ url: `${environment.apiUrl}/hostels`, timeout: REQUEST_TIMEOUT_MS }));
  studentResource = httpResource<StudentData>(() => this.regNo
    ? { url: `${environment.apiUrl}/student`, params: { id: this.regNo }, timeout: REQUEST_TIMEOUT_MS }
    : undefined);
  applicationResource = httpResource<ApplicationData[]>(() => this.regNo
    ? { url: `${environment.apiUrl}/user-applications`, params: { regNo: this.regNo }, timeout: REQUEST_TIMEOUT_MS }
    : undefined);

  private applications = computed(() => this.applicationResource.hasValue() ? this.applicationResource.value() ?? [] : []);
  pendingApplication = computed(() => this.applications().find(a => a.status?.toLowerCase() === 'pending'));
  needsRegistration = computed(() => this.isNotFound(this.studentResource.error()));

  hostels = computed(() => hostelsForGender(
    this.hostelResource.hasValue() ? this.hostelResource.value() ?? [] : [],
    this.studentResource.hasValue() ? this.studentResource.value()?.gender : undefined));
  // The API answers 404 when there are no hostels at all.
  hostelsFailed = computed(() => !!this.hostelResource.error() && !this.isNotFound(this.hostelResource.error()));

  bookingModel = signal<ApplicationData>({ ...EMPTY_APPLICATION, ...this.draft, registrationNo: this.regNo || this.draft?.registrationNo || '' });

  bookingForm = form(this.bookingModel, schema<ApplicationData>(path => {
    required(path.registrationNo, { message: 'Enter your registration number' });
    // Taken from the account when it has one, so it cannot be mistyped.
    readonly(path.registrationNo, () => !!this.regNo);
    required(path.preferredHostel, { message: 'Choose a hostel' });
    required(path.applicationPeriod, { message: 'Enter the application period' });
    validate(path.applicationPeriod, ({ value }) => this.applications().some(a =>
      a.status?.toLowerCase() !== 'rejected' && samePeriod(a.applicationPeriod, value()))
      ? { kind: 'duplicate', message: 'You already have an application for this period' }
      : undefined);

    hidden(path.disabilityDetails, ({ valueOf }) => valueOf(path.disability) !== 'Yes');
    required(path.disabilityDetails, { message: 'Describe your disability' });
    hidden(path.accommodationPeriod, ({ valueOf }) => valueOf(path.accommodatedBefore) !== 'Yes');
    required(path.accommodationPeriod, { message: 'Enter the accommodation period' });
    hidden(path.sponsor, ({ valueOf }) => valueOf(path.isSponsored) !== 'Yes');
    required(path.sponsor, { message: 'Enter the name of your sponsor' });
    hidden(path.helbAmount, ({ valueOf }) => valueOf(path.receivesHelb) !== 'Yes');
    required(path.helbAmount, { message: 'Enter the HELB amount per year' });
    hidden(path.bursaryAmount, ({ valueOf }) => valueOf(path.receivedBursary) !== 'Yes');
    required(path.bursaryAmount, { message: 'Enter the bursary amount' });
    hidden(path.workStudyPeriod, ({ valueOf }) => valueOf(path.workStudyBenefitsBefore) !== 'Yes');
    required(path.workStudyPeriod, { message: 'Enter the work study period' });
    hidden(path.specialExamPeriod, ({ valueOf }) => valueOf(path.specialExamsOnFinancialGrounds) !== 'Yes');
    required(path.specialExamPeriod, { message: 'Enter the period you deferred' });

    for (const period of [path.applicationPeriod, path.accommodationPeriod, path.workStudyPeriod, path.specialExamPeriod]) {
      pattern(period, /\d{2}/, { message: 'Include the year' });
    }
    for (const amount of [path.helbAmount, path.bursaryAmount]) {
      pattern(amount, /^\s*\d[\d,. ]*$/, { message: 'Enter the amount in numbers only' });
    }

    required(path.reasonsForConsideration, { message: 'Tell us why you should be considered' });
    validate(path.reasonsForConsideration, ({ value }) => value() && !value().trim()
      ? { kind: 'blank', message: 'Tell us why you should be considered' }
      : undefined);

    for (const [key, limit] of Object.entries(LIMITS)) {
      maxLength(path[key as keyof typeof LIMITS], limit, { message: `Use ${limit} characters or fewer` });
    }
  }), {
    submission: {
      action: async () => this.send(),
      onInvalid: () => {
        this.showSummary.set(true);
        setTimeout(() => this.summary()?.nativeElement.focus());
      },
    }
  });

  constructor() {
    effect(() => {
      const model = this.bookingModel();
      const untouched = JSON.stringify(model) === JSON.stringify({ ...EMPTY_APPLICATION, registrationNo: this.regNo });
      if (this.submitted || untouched) sessionStorage.removeItem(this.draftKey);
      else sessionStorage.setItem(this.draftKey, JSON.stringify(model));
    });
  }

  clearForm(): void {
    this.bookingForm().reset({ ...EMPTY_APPLICATION, registrationNo: this.regNo });
    this.draftRestored.set(false);
    this.showSummary.set(false);
    this.submitError.set('');
  }

  private async send(): Promise<void> {
    const data = { ...this.bookingModel() };
    for (const [question, detail] of FOLLOW_UPS) {
      data[detail] = data[question] === 'Yes' ? data[detail].trim() : '';
    }
    data.applicationPeriod = data.applicationPeriod.trim();
    data.reasonsForConsideration = data.reasonsForConsideration.trim();

    this.showSummary.set(false);
    this.submitError.set('');
    this.loading.set(true);
    try {
      await firstValueFrom(this.applicationService.createApplication(data));
      this.submitted = true;
      sessionStorage.removeItem(this.draftKey);
      this.toastService.add({ severity: 'success', summary: 'You have successfully applied for hostel booking', life: 3000 });
      this.router.navigate(['/uhb/student/application-details']);
    } catch (err) {
      this.submitError.set(this.describe(err));
    } finally {
      this.loading.set(false);
    }
  }

  private describe(err: unknown): string {
    const status = err instanceof HttpErrorResponse ? err.status : 0;
    if (status === 401 || status === 403) return 'Your session may have expired. Log out and sign in again.';
    if (status >= 500) return 'The server had a problem saving your application.';
    const message = extractErrorMessage(err)?.message;
    return typeof message === 'string' && message ? message : 'We could not send your application. Check your connection and try again.';
  }

  private readDraft(): ApplicationData | null {
    try {
      return JSON.parse(sessionStorage.getItem(this.draftKey) ?? 'null');
    } catch {
      return null;
    }
  }

  private isNotFound(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 404;
  }
}
