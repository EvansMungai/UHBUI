import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { Resources } from '../../../../core/services/resources';
import { AuthService } from '../../../../core/services/auth';
import { isNotFoundError, loadErrorMessage, REQUEST_TIMEOUT_MS } from '../../../../core/utils/application-status';
import { CreateSpecialUser } from './create-special-user';

const PAGE_SIZE = 20;
const get = (path: string) => ({ url: `${environment.apiUrl}/${path}`, timeout: REQUEST_TIMEOUT_MS });

interface Account { userName: string; roles: string[]; }

@Component({
  imports: [CreateSpecialUser],
  selector: 'app-change-user-role',
  styleUrl: './change-user-role.css',
  templateUrl: './change-user-role.html',
})
export class ChangeUserRole {
  private resources = inject(Resources);
  private ownName = inject(AuthService).getUser()?.userName?.toLowerCase();

  // The API returns one row for each role a user holds.
  userResource = httpResource<{ userName: string; role: string }[]>(() => get('users'));
  roleResource = httpResource<string[]>(() => get('roles'));

  readonly errorMessage = loadErrorMessage;

  loading = computed(() => this.userResource.isLoading() && !this.userResource.hasValue());
  failure = computed(() => {
    const error = this.userResource.error();
    return error && !isNotFoundError(error) ? error : undefined;
  });
  roles = computed(() => this.roleResource.hasValue() ? this.roleResource.value() ?? [] : []);
  // Students sign themselves up; every other role is created here.
  specialRoles = computed(() => this.roles().filter(role => role !== 'Student'));
  userNames = computed(() => this.accounts().map(a => a.userName));

  accounts = computed<Account[]>(() => {
    const byName = new Map<string, Account>();
    for (const { userName, role } of this.userResource.hasValue() ? this.userResource.value() ?? [] : []) {
      const account = byName.get(userName) ?? { userName, roles: [] };
      account.roles.push(role);
      byName.set(userName, account);
    }
    return [...byName.values()].sort((a, b) => a.userName.localeCompare(b.userName));
  });

  query = signal('');
  roleFilter = signal('');
  results = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.accounts().filter(a => (!q || a.userName.toLowerCase().includes(q))
      && (!this.roleFilter() || a.roles.includes(this.roleFilter())));
  });
  totalPages = computed(() => Math.max(1, Math.ceil(this.results().length / PAGE_SIZE)));
  currentPage = linkedSignal({ source: () => `${this.query()}|${this.roleFilter()}`, computation: () => 1 });
  rows = computed(() => this.results().slice((this.currentPage() - 1) * PAGE_SIZE, this.currentPage() * PAGE_SIZE));
  firstRow = computed(() => (this.currentPage() - 1) * PAGE_SIZE + 1);

  creating = signal(false);
  removing = signal('');
  changing = signal('');
  newRole = linkedSignal({ source: () => this.changing(), computation: () => '' });
  saving = signal(false);
  message = signal('');
  error = signal('');

  // Why a role cannot be changed, or an empty string when it can.
  blocker(account: Account): string {
    if (account.userName.toLowerCase() === this.ownName) return 'This is your account. Another administrator has to change it.';
    if (account.userName.includes('/')) return 'The "/" in this username means its role cannot be changed here.';
    return '';
  }

  // Why an account cannot be removed, or an empty string when it can.
  removeBlocker(account: Account): string {
    if (account.userName.toLowerCase() === this.ownName) return 'This is your account. Another administrator has to remove it.';
    if (account.userName.includes('/')) return 'The "/" in this username means it cannot be removed here.';
    return '';
  }

  start(userName: string) {
    this.open(this.changing, userName);
  }

  startRemove(userName: string) {
    this.open(this.removing, userName);
  }

  startCreate() {
    this.open(this.creating, true);
  }

  created({ userName, role }: { userName: string; role: string }) {
    this.creating.set(false);
    this.message.set(`${userName} can now sign in as ${role}.`);
    this.userResource.reload();
  }

  async remove(account: Account) {
    if (this.saving() || this.removeBlocker(account)) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.resources.removeUser(account.userName));
      this.message.set(`${account.userName} has been removed.`);
      this.removing.set('');
    } catch (error) {
      const status = error instanceof HttpErrorResponse ? error.status : 0;
      this.error.set(status === 404 ? `${account.userName} no longer exists.`
        : status === 400 ? `The server would not remove ${account.userName}.`
        : `We could not confirm that ${account.userName} was removed. Check the list below. ${loadErrorMessage(error)}`);
    } finally {
      this.saving.set(false);
      this.userResource.reload();
    }
  }

  // Only one panel is open at a time.
  private open<T>(panel: { set(value: T): void }, value: T) {
    this.changing.set('');
    this.removing.set('');
    this.creating.set(false);
    this.message.set('');
    this.error.set('');
    panel.set(value);
  }

  async change(account: Account) {
    const role = this.newRole();
    // Only roles the API lists: changing one removes the old roles first.
    if (!this.roles().includes(role) || this.saving() || this.blocker(account)) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.resources.assignRole(account.userName, role));
      this.message.set(`${account.userName} is now ${role}. It applies the next time they sign in.`);
      this.changing.set('');
    } catch (error) {
      this.error.set(`We could not confirm the change for ${account.userName}. Check their role below. ${loadErrorMessage(error)}`);
    } finally {
      this.saving.set(false);
      this.userResource.reload();
    }
  }
}
