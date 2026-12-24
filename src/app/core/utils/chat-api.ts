import { HttpClient, HttpDownloadProgressEvent, HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { distinctUntilChanged, filter, map, Observable, timeout, TimeoutError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatPayloadMessage } from '../models/chat.types';
import { findReply, isEventStream, readEventStream } from './event-stream';

/** Generous, because the backend may be waking from idle before the model even starts. */
export const CHAT_TIMEOUT_MS = 90_000;

/**
 * Turns a response body into the reply so far. The backend streams server-sent events;
 * plain text/Markdown and JSON with the reply under a common key are accepted too.
 * Returns '' while there is nothing to show yet.
 */
export function readReply(body: string, done: boolean): string {
  if (isEventStream(body)) {
    // Until the response ends, the last line may still be arriving.
    const complete = done ? body : body.slice(0, body.lastIndexOf('\n') + 1);
    return readEventStream(complete).trim();
  }
  // Other formats can only be read once whole.
  if (!done) return '';
  let data: unknown = body;
  try {
    data = JSON.parse(body);
  } catch {
    // Not JSON: the body is the reply.
  }
  return findReply(data)?.trim() ?? '';
}

export function describeError(error: unknown): string {
  if (error instanceof TimeoutError) return 'The assistant took too long to reply.';
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'Cannot reach the server. Check your internet connection.';
    if (error.status === 401 || error.status === 403) return 'Your session may have expired. Log out, sign in again, then retry.';
    if (error.status === 429) return 'Too many messages at once. Wait a moment, then retry.';
    if (error.status >= 500) return 'The assistant is unavailable right now.';
    return 'The assistant could not process that message.';
  }
  return 'The assistant sent a reply that could not be read.';
}

@Service()
export class ChatApi {
  private http = inject(HttpClient);

  /** Emits the whole reply so far each time more of it arrives, and completes when it ends. */
  // The Authorization header is added by the app's authInterceptor.
  send(messages: ChatPayloadMessage[]): Observable<string> {
    return this.http
      .post(`${environment.apiUrl}/api/chat`, { messages }, {
        responseType: 'text',
        observe: 'events',
        reportDownloadProgress: true,
      })
      .pipe(
        // `each`: the limit is on silence, so a long reply that keeps arriving is not cut off.
        timeout({ each: CHAT_TIMEOUT_MS }),
        map(event => {
          if (event.type === HttpEventType.DownloadProgress) {
            return readReply((event as HttpDownloadProgressEvent).partialText ?? '', false);
          }
          if (event.type !== HttpEventType.Response) return '';
          const reply = readReply(event.body ?? '', true);
          if (!reply) throw new Error('Unreadable chat response');
          return reply;
        }),
        filter(reply => !!reply),
        distinctUntilChanged(),
      );
  }
}
