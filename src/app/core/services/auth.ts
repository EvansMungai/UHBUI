import { inject, Service, signal } from '@angular/core';
import { AccessRequest, AccessResponse, User } from '../models/authentication';
import { HttpClient } from '@angular/common/http';
import { Observable, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Router } from '@angular/router';
import { REQUEST_TIMEOUT_MS } from '../utils/application-status';

const USER_KEY = 'user';
const TOKEN_KEY = 'access_token';

function readStoredUser(): User | null {
    try {
        const user = JSON.parse(sessionStorage.getItem(USER_KEY) ?? 'null');
        return Array.isArray(user?.roles) ? user : null;
    } catch {
        return null;
    }
}

@Service()
export class AuthService {
    private currentUser = signal<User | null>(readStoredUser());
    private router = inject(Router);
    private http = inject(HttpClient);

    setToken(token: string): void {
        sessionStorage.setItem(TOKEN_KEY, token);
    }

    getToken(): string | null {
        return sessionStorage.getItem(TOKEN_KEY);
    }

    setUser(user: User) {
        this.currentUser.set(user);
        // Per tab: survives a reload, but is gone when a shared computer's tab is closed.
        sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    }

    getUser() {
        return this.currentUser();
    }

    getRoles(): string[] {
        return this.currentUser()?.roles ?? [];
    }

    hasAnyRole(roles: string[]): boolean {
        const userRoles = this.getRoles();
        return roles.some(role => userRoles.includes(role));
    }

    clearToken(): void {
        return sessionStorage.removeItem(TOKEN_KEY);
    }

    login(data: AccessRequest): Observable<AccessResponse> {
        return this.http.post<AccessResponse>(`${environment.apiUrl}/login`, data, { params: { platform: 'web' } })
    }
    register(data: AccessRequest): Observable<AccessResponse> {
        return this.http.post<AccessResponse>(`${environment.apiUrl}/register`, data, { params: { platform: 'web' } });
    }
    changePassword(data: { currentPassword: string; newPassword: string; confirmPassword: string }): Observable<string> {
        // The reply is a plain sentence, so it is read as text.
        return this.http.put(`${environment.apiUrl}/change-password`, data, { responseType: 'text' })
            .pipe(timeout(REQUEST_TIMEOUT_MS));
    }
    logout(): void {
        this.clearToken();
        this.currentUser.set(null);
        sessionStorage.removeItem(USER_KEY);
        // Unsent booking drafts hold disability and financial details.
        Object.keys(sessionStorage).filter(key => key.startsWith('booking-draft:')).forEach(key => sessionStorage.removeItem(key));
        this.router.navigate(['/'])
    }

}
