import { ApplicationData } from '../models/application';

export type QueueTab = 'pending' | 'accepted' | 'rejected';
export interface QueueFilters { q?: string; hostel?: string; period?: string; }

// Anything not yet decided is still waiting.
export const tabOf = (a: ApplicationData): QueueTab => {
  const status = a.status?.toLowerCase();
  return status === 'accepted' || status === 'rejected' ? status : 'pending';
};

// Pending work is oldest first; decisions already made are newest first. The API returns neither.
export function queue(applications: ApplicationData[], tab: QueueTab, filters: QueueFilters): ApplicationData[] {
  const q = filters.q?.trim().toLowerCase();
  const direction = tab === 'pending' ? 1 : -1;
  return applications
    .filter(a => tabOf(a) === tab
      && (!q || a.registrationNo?.toLowerCase().includes(q))
      && (!filters.hostel || a.preferredHostel === filters.hostel)
      && (!filters.period || a.applicationPeriod === filters.period))
    .sort((a, b) => direction * ((a.applicationNo ?? 0) - (b.applicationNo ?? 0)));
}
