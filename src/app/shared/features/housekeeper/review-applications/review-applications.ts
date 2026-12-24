import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApplicationData } from '../../../../core/models/application';
import { environment } from '../../../../../environments/environment';
import { isNotFoundError, loadErrorMessage, REQUEST_TIMEOUT_MS, statusStyle } from '../../../../core/utils/application-status';
import { queue, QueueTab, tabOf } from '../../../../core/utils/review-queue';
import { StatusBadge } from '../../../components/status-badge/status-badge';

const PAGE_SIZE = 20;
const TABS: { id: QueueTab; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'rejected', label: 'Rejected' },
];

@Component({
  imports: [RouterLink, StatusBadge],
  selector: 'app-review-applications',
  styleUrl: './review-applications.css',
  templateUrl: './review-applications.html',
})
export class ReviewApplications {
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // Kept in the address, so going back from an application lands on the same place in the queue.
  readonly tab = input<string>();
  readonly q = input<string>();
  readonly hostel = input<string>();
  readonly period = input<string>();
  readonly page = input<string>();

  readonly tabs = TABS;
  readonly statusStyle = statusStyle;
  readonly errorMessage = loadErrorMessage;

  applicationResource = httpResource<ApplicationData[]>(() => ({ url: `${environment.apiUrl}/applications`, timeout: REQUEST_TIMEOUT_MS }));

  applications = computed(() => this.applicationResource.hasValue() ? this.applicationResource.value() ?? [] : []);
  // A 404 is how the API says "none".
  failure = computed(() => {
    const error = this.applicationResource.error();
    return error && !isNotFoundError(error) ? error : undefined;
  });

  activeTab = computed<QueueTab>(() => TABS.find(t => t.id === this.tab())?.id ?? 'pending');
  counts = computed(() => {
    const counts = { pending: 0, accepted: 0, rejected: 0 };
    for (const a of this.applications()) counts[tabOf(a)]++;
    return counts;
  });
  filtering = computed(() => !!(this.q() || this.hostel() || this.period()));
  results = computed(() => queue(this.applications(), this.activeTab(), { q: this.q(), hostel: this.hostel(), period: this.period() }));

  hostels = computed(() => this.options(a => a.preferredHostel));
  periods = computed(() => this.options(a => a.applicationPeriod));

  totalPages = computed(() => Math.max(1, Math.ceil(this.results().length / PAGE_SIZE)));
  currentPage = linkedSignal(() => Math.min(Math.max(1, Number(this.page()) || 1), this.totalPages()));
  rows = computed(() => this.results().slice((this.currentPage() - 1) * PAGE_SIZE, this.currentPage() * PAGE_SIZE));
  firstRow = computed(() => (this.currentPage() - 1) * PAGE_SIZE + 1);

  queryParams = computed(() => ({
    tab: this.tab() || null, q: this.q() || null, hostel: this.hostel() || null,
    period: this.period() || null, page: this.currentPage() > 1 ? this.currentPage() : null,
  }));

  // Changing what is listed starts again from the first page.
  show(params: { tab?: string | null; q?: string | null; hostel?: string | null; period?: string | null; page?: number | null }) {
    this.router.navigate([], {
      relativeTo: this.route, queryParams: { page: null, ...params }, queryParamsHandling: 'merge', replaceUrl: true,
    });
  }

  private options(pick: (a: ApplicationData) => string): string[] {
    return [...new Set(this.applications().map(pick).filter(Boolean))].sort();
  }
}
