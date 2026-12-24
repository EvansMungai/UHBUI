import { Component, computed, linkedSignal, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { ApplicationData } from '../../../../core/models/application';
import { HostelData, RoomData } from '../../../../core/models/hostel';
import { environment } from '../../../../../environments/environment';
import { isNotFoundError, loadErrorMessage, REQUEST_TIMEOUT_MS, statusKey, statusStyle } from '../../../../core/utils/application-status';
import { occupies, roomHolders } from '../../../../core/utils/allocations';
import { StatusBadge } from '../../../components/status-badge/status-badge';

const PAGE_SIZE = 20;
const get = (path: string) => ({ url: `${environment.apiUrl}/${path}`, timeout: REQUEST_TIMEOUT_MS });

interface Allocation { application: ApplicationData; hostel: string; problems: string[]; }

@Component({
  imports: [RouterLink, StatusBadge],
  selector: 'app-rooms-allocated',
  styleUrl: './rooms-allocated.css',
  templateUrl: './rooms-allocated.html',
})
export default class RoomsAllocated {
  readonly statusStyle = statusStyle;
  readonly errorMessage = loadErrorMessage;

  applicationResource = httpResource<ApplicationData[]>(() => get('assigned-applications'));
  roomResource = httpResource<RoomData[]>(() => get('rooms'));
  hostelResource = httpResource<HostelData[]>(() => get('hostels'));

  loading = computed(() => this.applicationResource.isLoading() || this.roomResource.isLoading() || this.hostelResource.isLoading());
  failure = computed(() => {
    const error = this.applicationResource.error();
    return error && !isNotFoundError(error) ? error : undefined;
  });
  // Without rooms and hostels the list still shows, but a wrong-hostel room cannot be spotted.
  hostelsUnknown = computed(() => !!this.roomResource.error() || !!this.hostelResource.error());

  private allocations = computed<Allocation[]>(() => {
    const assigned = this.applicationResource.hasValue() ? this.applicationResource.value() ?? [] : [];
    const rooms = this.roomResource.hasValue() ? this.roomResource.value() ?? [] : [];
    const hostels = this.hostelResource.hasValue() ? this.hostelResource.value() ?? [] : [];

    return assigned.map(application => {
      const hostelNo = rooms.find(r => r.roomNo === application.roomNo)?.hostelNo;
      const actual = hostels.find(h => h.hostelNo === hostelNo)?.hostelName;
      const problems: string[] = [];
      if (statusKey(application) === 'rejected') problems.push('Rejected, but still holds a room');
      if (occupies(application)
        && roomHolders(assigned, application.roomNo, application.applicationPeriod, application.applicationNo ?? 0).length) {
        problems.push('Another student has this room for the same period');
      }
      if (actual && actual !== application.preferredHostel) {
        problems.push(`Room is in ${actual}, but the application is for ${application.preferredHostel}`);
      }
      return { application, hostel: actual ?? application.preferredHostel, problems };
    }).sort((a, b) => a.hostel.localeCompare(b.hostel)
      || a.application.roomNo.localeCompare(b.application.roomNo, undefined, { numeric: true }));
  });

  total = computed(() => this.allocations().length);
  problemCount = computed(() => this.allocations().filter(a => a.problems.length).length);
  query = signal('');
  problemsOnly = signal(false);
  results = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.allocations().filter(a => (!this.problemsOnly() || a.problems.length)
      && (!q || [a.application.registrationNo, a.application.roomNo, a.hostel].some(v => v?.toLowerCase().includes(q))));
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.results().length / PAGE_SIZE)));
  currentPage = linkedSignal({ source: () => `${this.query()}|${this.problemsOnly()}`, computation: () => 1 });
  rows = computed(() => this.results().slice((this.currentPage() - 1) * PAGE_SIZE, this.currentPage() * PAGE_SIZE));
  firstRow = computed(() => (this.currentPage() - 1) * PAGE_SIZE + 1);
}
