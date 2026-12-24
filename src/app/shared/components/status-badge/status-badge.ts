import { Component, input } from '@angular/core';
import { Tone, TONE_ICONS } from '../../../core/utils/application-status';

// The label says the state; the icon and colour repeat it.
@Component({
  selector: 'app-status-badge',
  template: `
    <svg class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path [attr.d]="icons[tone()]" />
    </svg>
    <span><ng-content /></span>
  `,
  host: {
    class: 'inline-flex w-fit items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-2 text-sm font-semibold whitespace-nowrap',
    '[class]': "'tone-' + tone()",
  },
})
export class StatusBadge {
  readonly tone = input.required<Tone>();
  readonly icons = TONE_ICONS;
}
