import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../service/auth';

export function roleGuard(...allowedRoles: string[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    return auth.hasRole$(...allowedRoles).pipe(
      map((hasRole) => (hasRole ? true : router.createUrlTree(['/unauthorized'])))
    );
  };
}
