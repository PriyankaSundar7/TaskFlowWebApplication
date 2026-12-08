import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../service/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).getToken();

  const isAuthEndpoint = ['/auth/login', '/auth/register', '/auth/refresh'].some((path) =>
    req.url.includes(path)
  );

  if (!token || isAuthEndpoint) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};