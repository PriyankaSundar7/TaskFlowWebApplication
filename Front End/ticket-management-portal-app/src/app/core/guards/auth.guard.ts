import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../service/auth';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isLoggedIn$.pipe(
    map((isLoggedIn) =>
      isLoggedIn ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
    )
  );
};
