import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject, map, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest } from '../models/login-request.model';
import { LoginResponse } from '../models/login-response.model';
import { User } from '../models/user.model';

const TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'current_user';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private static nextId = 0;
readonly instanceId = ++AuthService.nextId;
constructor() { console.log('AuthService created, id =', this.instanceId); }
  private http = inject(HttpClient);
  private router = inject(Router);

  // Single source of truth for the current user
  private userSubject = new BehaviorSubject<User | null>(this.loadUser());

  readonly user$ = this.userSubject.asObservable();

  readonly currentUser$ = this.user$.pipe(
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly isLoggedIn$ = this.user$.pipe(
    map((user) => user !== null),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly isAdmin$ = this.user$.pipe(
    map((user) => this.normalizeRole(user?.role) === 'ADMIN'),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  hasRole$(...roles: string[]): Observable<boolean> {
    return this.user$.pipe(
      map((user) => {
        const userRole = this.normalizeRole(user?.role);
        return userRole !== null && roles.map((r) => this.normalizeRole(r)).includes(userRole);
      }),
      shareReplay({ bufferSize: 1, refCount: true })
    );
  }

  private normalizeRole(role: unknown): string | null {
    if (typeof role !== 'string') return null;
    // Handles 'ADMIN', 'admin', 'ROLE_ADMIN', 'role_admin' etc.
    return role.replace(/^role_/i, '').toUpperCase();
  }

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, request)
      .pipe(
        tap((res) => {
          localStorage.setItem(TOKEN_KEY, res.accessToken);
          if (res.refreshToken) {
            localStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken);
          }
          localStorage.setItem(USER_KEY, JSON.stringify(res.user));
          this.userSubject.next(res.user);
        })
      );
  }

  register(payload: { username: string; email: string; password: string }): Observable<unknown> {
    return this.http.post(`${environment.apiUrl}/auth/register`, payload);
  }

  refresh(): Observable<LoginResponse> {
    const refreshToken = this.getRefreshToken();
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken })
      .pipe(
        tap((res) => {
          localStorage.setItem(TOKEN_KEY, res.accessToken);
          if (res.refreshToken) {
            localStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken);
          }
        })
      );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSubject.next(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private loadUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      const user = JSON.parse(raw) as User;
      // Guard against stale shapes (e.g. old 'username' field)
      if (!user || typeof user.userName !== 'string') return null;
      return user;
    } catch {
      return null;
    }
  }
}