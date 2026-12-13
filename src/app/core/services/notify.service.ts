import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

// One place for pop-up messages, so they look and behave the same on every page
@Injectable({
  providedIn: 'root',
})
export class NotifyService {
  private snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 5000 });
  }

  // Errors are red and stay longer, so there is time to read them
  error(message: string): void {
    this.snackBar.open(message, 'Dismiss', {
      duration: 10000,
      panelClass: ['error-snackbar'], // defined in styles.scss
    });
  }
}
