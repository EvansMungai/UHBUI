import { ApplicationData } from '../models/application';
import { HostelData, RoomData } from '../models/hostel';
import { occupies } from './allocations';

const same = (a: string | undefined, b: string | undefined) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

export interface HostelSummary {
  hostel: HostelData;
  rooms: RoomData[];
  capacity: number;
  held: number;
  // Applications name the hostel by name, not by code.
  named: number;
}

export const byNumber = (a: RoomData, b: RoomData) => a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true });

export function summarise(hostels: HostelData[], rooms: RoomData[], applications: ApplicationData[]): HostelSummary[] {
  const held = new Set(applications.filter(occupies).map(a => a.roomNo));
  return [...hostels]
    .sort((a, b) => a.hostelName.localeCompare(b.hostelName, undefined, { numeric: true }))
    .map(hostel => {
      const own = rooms.filter(r => r.hostelNo === hostel.hostelNo).sort(byNumber);
      return {
        hostel,
        rooms: own,
        capacity: Number(hostel.capacity) || 0,
        held: own.filter(r => held.has(r.roomNo)).length,
        named: applications.filter(a => same(a.preferredHostel, hostel.hostelName)).length,
      };
    });
}

export const sameName = same;
