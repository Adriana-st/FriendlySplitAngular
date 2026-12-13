import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthCustomService } from './auth-custom.service';

// Lets the route open only for a logged-in user. Anyone else is sent to /login,
// with the page they wanted in ?returnUrl= so the login page can send them back afterwards.
// This is for the user experience only: the real protection is authenticateJWT in the API.
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthCustomService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  } else {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }
};
