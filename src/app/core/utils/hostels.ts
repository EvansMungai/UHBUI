import { HostelData } from '../models/hostel';

// Hostels for the other gender are left out. Unrecognised types stay, so a naming change cannot empty the list.
export function hostelsForGender(hostels: HostelData[], gender: string | undefined): HostelData[] {
  const g = gender?.toLowerCase();
  const other = g === 'female' ? 'male' : g === 'male' ? 'female' : '';
  return other ? hostels.filter(h => !h.type?.toLowerCase().startsWith(other)) : hostels;
}
