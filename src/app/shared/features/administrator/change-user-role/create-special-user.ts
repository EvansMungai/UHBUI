import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { form, FormField, FormRoot, pattern, required, schema, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Resources } from '../../../../core/services/resources';
import { loadErrorMessage } from '../../../../core/utils/application-status';
import { passwordRules } from '../../../../core/utils/password-rules';

@Component({
  imports: [FormRoot, FormField],
  selector: 'app-create-special-user',
  host: { class: 'block' },
  templateUrl: './create-special-user.html',
})
export class CreateSpecialUser {
  private resources = inject(Resources);

  readonly roles = input.required<string[]>();
  /** Usernames already in use, so a clash is caught before sending. */
  readonly taken = input<string[]>([]);
  readonly created = output<{ userName: string; role: string }>();
  readonly cancelled = output<void>();

  readonly saving = signal(false);
  readonly error = signal('');

  private model = signal({ userName: '', password: '', role: '' });
  // The same username and password rules the server applies.
  readonly userForm = form(this.model, schema(path => {
    required(path.userName, { message: 'Enter a username.' });
    pattern(path.userName, /^[a-zA-Z0-9\-._@+]+$/, { message: 'Use only letters, digits and - . _ @ +' });
    validate(path.userName, ({ value }) => this.taken().some(name => name.toLowerCase() === value().toLowerCase())
      ? { kind: 'taken', message: 'That username is already taken.' } : undefined);
    required(path.password, { message: 'Enter a password.' });
    passwordRules(path.password);
    required(path.role, { message: 'Choose a role.' });
  }), {
    submission: {
      onInvalid: field => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      action: async field => {
        const { userName, password, role } = field().value();
        this.saving.set(true);
        this.error.set('');
        try {
          await firstValueFrom(this.resources.createSpecialUser(userName, password, role));
          this.created.emit({ userName, role });
        } catch (error) {
          this.error.set(error instanceof HttpErrorResponse && error.status === 400
            ? 'The server rejected these details. The username may already be taken.'
            : loadErrorMessage(error));
        } finally {
          this.saving.set(false);
        }
      },
    },
  });
}
