import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../service/auth';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const isLoginCall = req.url.includes('/auth/login');
      const isRefreshCall = req.url.includes('/auth/refresh');

      // Silent refresh: on 401 (not login/refresh itself), try refreshing once and retry
      if (err.status === 401 && !isLoginCall && !isRefreshCall && auth.getRefreshToken()) {
        return auth.refresh().pipe(
          switchMap(() => {
            const retryReq = req.clone({
              setHeaders: { Authorization: `Bearer ${auth.getToken()}` },
            });
            return next(retryReq);
          }),
          catchError(() => {
            auth.logout();
            return throwError(() => err);
          })
        );
      }

      switch (err.status) {
        case 0:
          console.error('Cannot reach the server');
          break;

        case 401:
          // On the login call, 401 just means wrong credentials: let the form show it
          if (!isLoginCall) {
            auth.logout();
          }
          break;

        case 403:
          router.navigate(['/unauthorized']);
          break;

        default:
          if (err.status >= 500) {
            console.error('Server error', err.status);
          }
      }

      return throwError(() => err);
    })
  );
};