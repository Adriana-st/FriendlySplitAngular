import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

// All messages are written here, so nothing from the server is shown to the user.
// The URL and method pick the right message when one status means several things.
export function friendlyMessage(error: HttpErrorResponse, req: HttpRequest<unknown>): string {
  const isLogin = req.url.endsWith('/auth/login');
  const isRegister = req.url.endsWith('/auth/register');
  const isExpense = req.url.includes('/expenses');
  const isDelete = req.method === 'DELETE';

  switch (error.status) {
    case 0:
      // no answer at all: the API is not running, or there is no internet
      return 'Cannot reach the server. Check your connection and try again.';
    case 400:
      return 'Some of the details are not valid. Please check them and try again.';
    case 401:
      return isLogin ? 'Incorrect email or password.' : 'Your session has expired. Please log in again.';
    case 403:
      return 'You can only view and change your own trips.';
    case 404:
      return 'That item could not be found. It may have been deleted.';
    case 409:
      if (isRegister) return 'An account with that email already exists.';
      if (isDelete) return 'This person is on some expenses. Delete or change those expenses first.';
      return 'Someone on this trip already has that email address.';
    case 413:
      return 'That is too much data to save at once.';
    case 422:
      if (isExpense) return 'The expense date must be within the trip dates, and the payer must be on the trip.';
      return 'Some expenses would fall outside the new trip dates. Change or delete those expenses first.';
    case 429:
      // the rate limiter in the API's app.ts
      return 'Too many requests. Please wait a few minutes and try again.';
    default:
      // 500 and above: a problem on the server
      return 'Something went wrong on the server. Please try again later.';
  }
}

export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // the full error stays in the console for us, not on the screen for the user
      console.error(`HTTP ${error.status} ${req.method} ${req.url}`, error);
      return throwError(() => new Error(friendlyMessage(error, req)));
    }),
  );
