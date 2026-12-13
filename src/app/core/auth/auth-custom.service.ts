import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize, map, Observable, shareReplay, tap } from 'rxjs';
import { LoginUserDto, RegisterUserDto, User } from '../models/user';
import { NotifyService } from '../services/notify.service';
import { environment } from '../../../environments/environment';

// The API sends back only { token }; the user's details are inside the token
interface AuthResponse {
  token: string;
}

// What the API puts inside the JWT payload
interface TokenPayload {
  sub: string;   // the user's _id
  email: string;
  name: string;
  iat: number;   // issued at (seconds since 1970)
  exp: number;   // expires at (seconds since 1970)
}

@Injectable({
  providedIn: 'root',
})
export class AuthCustomService {
  private readonly apiUrl = `${environment.apiUri}/auth`;
  private http = inject(HttpClient);
  private router = inject(Router);
  private notify = inject(NotifyService);

  // private, writable state: only this service can change it
  private readonly _token = signal<string | null>(null);
  private readonly _currentUser = signal<User | null>(null);

  // public, read-only state for components to use
  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._token() !== null);

  private refreshTimer?: ReturnType<typeof setTimeout>;
  // the refresh request in progress, so we never send two at once
  private refreshInProgress$?: Observable<string>;

  get token(): string | null {
    return this._token();
  }

  addUser(user: RegisterUserDto): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/register`, user);
  }

  login(userCredentials: LoginUserDto): Observable<void> {
    return this.http
      // withCredentials: accept the refresh-token cookie the API sets
      .post<AuthResponse>(`${this.apiUrl}/login`, userCredentials, { withCredentials: true })
      .pipe(
        tap(res => this.setSession(res)),
        map(() => undefined)
      );
  }

  // Tell the API to delete the refresh token and clear the cookie,
  // then log out locally without waiting for the reply.
  logout(): void {
    this.http
      .post(`${this.apiUrl}/logout`, {}, { withCredentials: true })
      .subscribe({ error: () => { } });
    this.clearSession();
    this.router.navigate(['/login']);
  }

  // Swap the refresh-token cookie for a new access token.
  // Returns the new access token so the interceptor can retry the failed request.
  refresh(): Observable<string> {
    if (!this.refreshInProgress$) {
      this.refreshInProgress$ = this.http
        .post<AuthResponse>(`${this.apiUrl}/refresh`, {}, { withCredentials: true })
        .pipe(
          tap(res => this.setSession(res)),
          map(res => res.token),
          finalize(() => (this.refreshInProgress$ = undefined)),
          shareReplay(1)
        );
    }
    return this.refreshInProgress$;
  }

  // Takes the JWT and returns the payload as an object
  private decodeToken(token: string): TokenPayload {
    // JWTs use Base64URL; atob() needs standard Base64, so swap - and _ back
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64)) as TokenPayload;
  }

  // Sets a timer that refreshes the token 30 seconds before it expires
  private scheduleRefresh(payload: TokenPayload): void {
    const msLeft = payload.exp * 1000 - Date.now();
    const refreshIn = Math.max(msLeft - 30_000, 0); // 30 seconds early
    clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      this.refresh().subscribe({
        error: () => {
          // the refresh token has expired or was revoked
          this.logout();
          this.notify.error('Your session has expired. Please log in again.');
        },
      });
    }, refreshIn);
  }

  // Stores the token, sets the current user from its payload and schedules the next refresh
  private setSession(res: AuthResponse): void {
    this._token.set(res.token);
    const payload = this.decodeToken(res.token);
    this._currentUser.set({ _id: payload.sub, name: payload.name, email: payload.email });
    this.scheduleRefresh(payload);
  }

  // Cancels the timer and clears the user's state
  private clearSession(): void {
    clearTimeout(this.refreshTimer);
    this._token.set(null);
    this._currentUser.set(null);
  }
}
