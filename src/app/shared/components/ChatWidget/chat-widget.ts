import { afterRenderEffect, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { AuthService } from '../../../core/services/auth';
import { ChatStore } from '../../../core/utils/chat-store';
import { ChatMarkdownPipe } from '../../../core/utils/markdown.pipe';

// Each message lists only what the backend's chat tools allow that role to do.
const WELCOME_MESSAGES: Record<string, string> = {
  Student: 'I can help you browse hostels and rooms, apply for accommodation, check, change or cancel your applications, and keep your student details up to date.',
  Housekeeper: 'I can help you find and count applications, accept or reject them.',
  Matron: 'I can help you view accepted and assigned applications, allocate or change rooms.',
  Admin: 'I can help you manage hostels and rooms and view, add, update or remove student records.',
};
const DEFAULT_WELCOME_MESSAGE = 'Ask a question about hostel applications and rooms.';

@Component({
  imports: [ChatMarkdownPipe],
  selector: 'app-chat-widget',
  templateUrl: './chat-widget.html',
  host: { class: 'contents', '(document:keydown.escape)': 'close()' }
})
export class ChatWidget {
  protected readonly chat = inject(ChatStore);
  private readonly auth = inject(AuthService);

  protected readonly welcome = computed(
    () => WELCOME_MESSAGES[this.auth.getRoles()[0]] ?? DEFAULT_WELCOME_MESSAGE,
  );

  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private readonly input = viewChild<ElementRef<HTMLTextAreaElement>>('input');
  private readonly launcher = viewChild.required<ElementRef<HTMLButtonElement>>('launcher');

  constructor() {
    // Keep the newest entry in view, including when the panel is reopened.
    afterRenderEffect(() => {
      this.chat.messages();
      this.chat.pending();
      this.chat.error();
      const log = this.log()?.nativeElement;
      if (log) log.scrollTop = log.scrollHeight;
    });
    // The input only exists while the panel is open, so this runs once per opening.
    afterRenderEffect(() => this.input()?.nativeElement.focus());
  }

  toggle(): void {
    if (this.chat.open()) this.close();
    else this.chat.open.set(true);
  }

  close(): void {
    if (!this.chat.open()) return;
    this.chat.open.set(false);
    this.launcher().nativeElement.focus();
  }

  onEnter(event: Event): void {
    const key = event as KeyboardEvent;
    // Shift+Enter adds a line; Enter while composing (IME) only confirms the text.
    if (key.shiftKey || key.isComposing) return;
    key.preventDefault();
    this.chat.send();
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.chat.send();
  }
}
