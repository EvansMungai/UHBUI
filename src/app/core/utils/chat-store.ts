import { effect, inject, linkedSignal, Service, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../services/auth';
import { ChatApi, describeError } from './chat-api';
import { ChatMessage } from '../models/chat.types';

/**
 * Holds the conversation in memory, so it survives closing the panel and moving between pages.
 * Nothing is persisted, and everything is dropped when the signed-in user changes,
 * so the next person on a shared computer never sees it.
 */
@Service()
export class ChatStore {
  private api = inject(ChatApi);
  private auth = inject(AuthService);
  private request: Subscription | undefined;

  private readonly user = () => this.auth.getUser();

  readonly open = linkedSignal({ source: this.user, computation: () => false });
  readonly draft = linkedSignal({ source: this.user, computation: () => '' });
  readonly messages = linkedSignal({ source: this.user, computation: (): ChatMessage[] => [] });
  readonly error = linkedSignal({ source: this.user, computation: (): string | null => null });
  readonly pending = linkedSignal({ source: this.user, computation: () => false });

  constructor() {
    // A reply still on its way belongs to the previous user: cancel it.
    effect(() => {
      this.user();
      untracked(() => this.request?.unsubscribe());
    });
  }

  send(): void {
    const content = this.draft().trim();
    if (!content || this.pending()) return;
    this.draft.set('');
    this.messages.update(all => [...all, { id: crypto.randomUUID(), role: 'user', content }]);
    this.post();
  }

  retry(): void {
    if (this.pending() || !this.error()) return;
    this.messages.update(all => all.map((m, i) => (i === all.length - 1 ? { ...m, failed: false } : m)));
    this.post();
  }

  private post(): void {
    const owner = this.user();
    const history = this.messages()
      .filter(m => !m.failed)
      .map(({ role, content }) => ({ role, content }));

    this.pending.set(true);
    this.error.set(null);
    const id = crypto.randomUUID();
    this.request = this.api.send(history).subscribe({
      next: content => {
        if (this.user() !== owner) return;
        // Each value is the reply so far, so it replaces what is shown.
        this.messages.update(all => [...all.filter(m => m.id !== id), { id, role: 'assistant', content }]);
      },
      complete: () => {
        if (this.user() === owner) this.pending.set(false);
      },
      error: (error: unknown) => {
        if (this.user() !== owner) return;
        // Drop a half-received reply and mark the question as unanswered, ready for Retry.
        this.messages.update(all => {
          const kept = all.filter(m => m.id !== id);
          return kept.map((m, i) => (i === kept.length - 1 ? { ...m, failed: true } : m));
        });
        this.error.set(describeError(error));
        this.pending.set(false);
      },
    });
  }
}
