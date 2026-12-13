import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthCustomService } from '../../../../core/auth/auth-custom.service';
import { NotifyService } from '../../../../core/services/notify.service';
import { RegisterUserDto } from '../../../../core/models/user';
import { notBlank } from '../../../../shared/not-blank.validator';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private fb = inject(NonNullableFormBuilder);
  private authService = inject(AuthCustomService);
  private router = inject(Router);
  private notify = inject(NotifyService);

  readonly submitting = signal(false);
  readonly saveError = signal<string | null>(null);

  // Same rules as registerZSchema in the API, so the API should never have to reject the form
  readonly registerForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(60), notBlank]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]],
  });

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }
    const user: RegisterUserDto = this.registerForm.getRawValue();
    this.submitting.set(true);
    this.saveError.set(null);

    this.authService
      .addUser(user)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.notify.success('Account created. Please log in.');
          this.router.navigate(['/login']);
        },
        error: (err: Error) => this.saveError.set(err.message),
      });
  }
}
