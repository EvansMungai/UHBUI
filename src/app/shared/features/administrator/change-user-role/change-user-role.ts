import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { Resources } from '../../../../core/services/resources';
import { AuthService } from '../../../../core/services/auth';
import { isNotFoundError, loadErrorMessage, REQUEST_TIMEOUT_MS } from '../../../../core/utils/application-status';

const PAGE_SIZE = 20;
const get = (path: string) => ({ url: `${environment.apiUrl}/${path}`, timeout: REQUEST_TIMEOUT_MS });

interface Account { userName: string; roles: string[]; }

@Component({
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

  start(userName: string) {
    this.changing.set(userName);
    this.message.set('');
    this.error.set('');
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
