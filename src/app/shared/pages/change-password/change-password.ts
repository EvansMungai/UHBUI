import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required, schema, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { loadErrorMessage } from '../../../core/utils/application-status';
import { passwordRules } from '../../../core/utils/password-rules';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

/** A refusal (400) lists its reasons as JSON, e.g. ["Incorrect password."]. */
function changeError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse) || error.status !== 400) return loadErrorMessage(error);
  try {
    const reasons: unknown = JSON.parse(error.error);
    if (Array.isArray(reasons) && reasons.length) return reasons.join(' ');
  } catch {
    // Not a list of reasons.
  }
  return 'The server would not change your password. Check what you entered.';
}

@Component({
  imports: [FormRoot, FormField],
  selector: 'app-change-password',
  templateUrl: './change-password.html',
})
export class ChangePassword {
  private auth = inject(AuthService);

  readonly saving = signal(false);
  readonly error = signal('');
  readonly message = signal('');

  private model = signal({ ...EMPTY });

  // Null until something is typed in the confirmation box.
  readonly passwordsMatch = computed(() => {
    const { newPassword, confirmPassword } = this.model();
    return confirmPassword ? confirmPassword === newPassword : null;
  });

  // Ticked off as the new password is typed, like the sign-up form.
  readonly requirements = computed(() => {
    const password = this.model().newPassword;
    return [
      { label: 'At least 6 characters', met: password.length >= 6 },
      { label: 'At least one uppercase letter', met: /[A-Z]/.test(password) },
      { label: 'At least one lowercase letter', met: /[a-z]/.test(password) },
      { label: 'At least one digit', met: /[0-9]/.test(password) },
      { label: 'At least one special character', met: /[^a-zA-Z0-9]/.test(password) },
    ];
  });
  readonly passwordForm = form(this.model, schema(path => {
    required(path.currentPassword, { message: 'Enter your current password.' });
    required(path.newPassword, { message: 'Enter a new password.' });
    passwordRules(path.newPassword);
    required(path.confirmPassword, { message: 'Enter the new password again.' });
    validate(path.confirmPassword, ({ value, valueOf }) => value() !== valueOf(path.newPassword)
      ? { kind: 'mismatch', message: 'The passwords do not match.' } : undefined);
  }), {
    submission: {
      onInvalid: field => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      action: async field => {
        this.saving.set(true);
        this.error.set('');
        this.message.set('');
        try {
          await firstValueFrom(this.auth.changePassword(field().value()));
          this.passwordForm().reset({ ...EMPTY });
          this.message.set('Your password has been changed. Use it the next time you sign in.');
        } catch (error) {
          this.error.set(changeError(error));
        } finally {
          this.saving.set(false);
        }
      },
    },
  });
}
