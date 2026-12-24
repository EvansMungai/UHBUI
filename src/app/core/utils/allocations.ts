import { ApplicationData } from '../models/application';
import { QueueFilters } from './review-queue';

export type AllocationTab = 'waiting' | 'allocated';

const MONTHS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g;

// Periods are typed by hand, so "January – April 2026" has to match "Jan - Apr 2026".
export const periodKey = (period: string | undefined) =>
  (period ?? '').toLowerCase().replace(MONTHS, '$1').replace(/[^a-z0-9]/g, '');

// An unreadable period is treated as overlapping: better to hide a room than to give it out twice.
export const samePeriod = (a: string, b: string) => !periodKey(a) || !periodKey(b) || periodKey(a) === periodKey(b);

// One student to a room in each period. A rejected application may still name a room, but does not occupy it.
export const occupies = (a: ApplicationData) => !!a.roomNo && a.status?.toLowerCase() !== 'rejected';

export const roomHolders = (assigned: ApplicationData[], roomNo: string, period: string, exceptNo: number) =>
  assigned.filter(a => a.applicationNo !== exceptNo && occupies(a) && a.roomNo === roomNo && samePeriod(a.applicationPeriod, period));

// Students still waiting are oldest first; rooms already given are newest first.
export function allocationQueue(accepted: ApplicationData[], tab: AllocationTab, filters: QueueFilters): ApplicationData[] {
  const q = filters.q?.trim().toLowerCase();
  const direction = tab === 'waiting' ? 1 : -1;
  return accepted
    .filter(a => !!a.roomNo === (tab === 'allocated')
      && (!q || a.registrationNo?.toLowerCase().includes(q))
      && (!filters.hostel || a.preferredHostel === filters.hostel)
      && (!filters.period || a.applicationPeriod === filters.period))
    .sort((a, b) => direction * ((a.applicationNo ?? 0) - (b.applicationNo ?? 0)));
}
