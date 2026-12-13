import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { catchError, of } from 'rxjs';
import { routes } from './app.routes';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { AuthCustomService } from './core/auth/auth-custom.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Errors come back through the list in reverse, so authInterceptor sees 
    // the real status (401) before errorInterceptor turns it into a message
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
    // On startup, swap the refresh-token cookie for an access token, so a page reload
    // keeps the user logged in. 
    provideAppInitializer(() => {
      const auth = inject(AuthCustomService);
      return auth.refresh().pipe(catchError(() => of(null))); // not logged in: start normally
    }),
  ],
};
