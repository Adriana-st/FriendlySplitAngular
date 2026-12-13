import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { catchError, switchMap, throwError } from 'rxjs';
import { inject } from '@angular/core';
import { AuthCustomService } from '../auth/auth-custom.service';
import { NotifyService } from '../services/notify.service';
import { environment } from '../../../environments/environment';

// If there is a token, returns a copy of the request with it attached as a Bearer token;
// otherwise returns the request unchanged
function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

// Auth routes must NOT trigger a refresh: a 401 from login just means a wrong password,
// and a 401 from refresh would send us round in a loop.
function isAuthPath(url: string): boolean {
  const authPaths = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
  return authPaths.some(path => url.startsWith(`${environment.apiUri}${path}`));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthCustomService);
  const notify = inject(NotifyService);

  // Never send our token to another server: only requests to our own API get it
  if (!req.url.startsWith(environment.apiUri)) {
    return next(req);
  }

  return next(withToken(req, authService.token)).pipe(
    catchError((err) => {
      // Expired or missing access token on a normal API route (e.g. the laptop was asleep,
      // so the refresh timer did not run): get a new token, then send the same request again
      if (err.status === 401 && !isAuthPath(req.url)) {
        return authService.refresh().pipe(
          catchError(() => {
            // the refresh token has expired too, so the user has to log in again
            authService.logout();
            notify.error('Your session has expired. Please log in again.');
            return throwError(() => err);
          }),
          switchMap(newToken => next(withToken(req, newToken)))
        );
      }
      return throwError(() => err);
    })
  );
};
