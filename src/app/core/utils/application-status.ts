import { HttpErrorResponse } from '@angular/common/http';
import { ApplicationData } from '../models/application';

// Generous, so a sleeping backend can wake up before we give up.
export const REQUEST_TIMEOUT_MS = 60_000;

export type Tone = 'pending' | 'accepted' | 'rejected' | 'info' | 'neutral';

export interface StatusStyle { tone: Tone; panel: string; icon: string; }

export const TONE_ICONS: Record<Tone, string> = {
  pending: 'M12 7v5l3 2',
  accepted: 'M8 12.5l2.5 2.5L16 9.5',
  rejected: 'M9 9l6 6M15 9l-6 6',
  info: 'M12 11v5M12 8h.01',
  neutral: 'M8 12h8',
};

// Each status owns its surface; text and icons inherit the hue (see .tone-* in styles.css).
const style = (tone: Tone): StatusStyle => ({ tone, panel: `tone-${tone}`, icon: TONE_ICONS[tone] });
const STATUS_STYLES: Record<string, StatusStyle> = {
  pending: style('pending'),
  accepted: style('accepted'),
  rejected: style('rejected'),
};
const UNKNOWN_STATUS = style('neutral');

export const statusKey = (application?: ApplicationData) => (application?.status ?? '').toLowerCase();

export const statusStyle = (application?: ApplicationData) => STATUS_STYLES[statusKey(application)] ?? UNKNOWN_STATUS;

export function statusNote(application?: ApplicationData): string {
  switch (statusKey(application)) {
    case 'pending': return 'Waiting for review.';
    case 'accepted': return application?.roomNo
      ? 'Your application was accepted and your room is assigned.'
      : 'Your application was accepted. A room has not been assigned yet.';
    case 'rejected': return 'Your application was not accepted.';
    default: return '';
  }
}

// The API returns applications in no particular order.
export const newestFirst = (applications: ApplicationData[]) =>
  [...applications].sort((a, b) => (b.applicationNo ?? 0) - (a.applicationNo ?? 0));

export const isNotFoundError = (error: unknown) => error instanceof HttpErrorResponse && error.status === 404;

export function loadErrorMessage(error: unknown): string {
  const status = error instanceof HttpErrorResponse ? error.status : 0;
  if (status === 401 || status === 403) return 'Your session may have expired. Log out and sign in again.';
  if (status === 429) return 'Too many requests. Wait a moment, then try again.';
  if (status >= 500) return 'The server had a problem. Try again in a moment.';
  return 'We could not reach the server. Check your connection and try again.';
}
