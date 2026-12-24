import { minLength, pattern, SchemaPath } from '@angular/forms/signals';

/** The rules the server applies to a new password. */
export function passwordRules(path: SchemaPath<string>): void {
  minLength(path, 6, { message: 'Use at least 6 characters.' });
  pattern(path, /[A-Z]/, { message: 'Add an uppercase letter.' });
  pattern(path, /[a-z]/, { message: 'Add a lowercase letter.' });
  pattern(path, /[0-9]/, { message: 'Add a digit.' });
  pattern(path, /[^a-zA-Z0-9]/, { message: 'Add a special character.' });
}
