import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NotifyService } from '../../../../core/services/notify.service';
import { CreateExpenseDto, EXPENSE_CATEGORIES } from '../../models/expense.model';
import { ExpenseService } from '../../services/expense.service';
import { Participant } from '../../../participants/models/participant.model';
import { ParticipantService } from '../../../participants/services/participant.service';
import { TripService } from '../../../trips/services/trip.service';
import { notBlank } from '../../../../shared/not-blank.validator';

@Component({
  selector: 'app-expense-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatSelectModule,
    MatProgressBarModule,
  ],
  templateUrl: './expense-form.html',
  styleUrl: './expense-form.scss',
})

export class ExpenseForm implements OnInit {
  private formBuilder = inject(FormBuilder);
  private expenseService = inject(ExpenseService);
  private participantService = inject(ParticipantService);
  private tripService = inject(TripService);
  private router = inject(Router);
  private notify = inject(NotifyService);

  readonly tripId = input.required<string>();

  readonly categories = EXPENSE_CATEGORIES;
  readonly people = signal<Participant[]>([]);
  readonly peopleLoaded = signal(false); // stops the 'no people' message flashing while loading
  // The trip's first and last day used for the date picker's min and max
  readonly tripStart = signal('');
  readonly tripEnd = signal('');
  saving = signal(false);
  saveError = signal<string | null>(null);

  // The expense date must be inside the trip
  private withinTrip = (control: AbstractControl): ValidationErrors | null => {
    const date = control.value;
    if (!date || !this.tripStart()) return null; 
    return date < this.tripStart() || date > this.tripEnd() ? { outsideTrip: true } : null;
  };

  expenseForm = this.formBuilder.nonNullable.group({
    description: ['', [Validators.required, Validators.maxLength(120), notBlank]],
    amount: this.formBuilder.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    category: ['food', Validators.required],
    paidBy: ['', Validators.required],
    date: ['', [Validators.required, this.withinTrip]],
  });

  ngOnInit(): void {
    // The trip's dates, for the date picker
    this.tripService.getTripById(this.tripId()).subscribe({
      next: (trip) => {
        this.tripStart.set(trip.startDate.slice(0, 10));
        this.tripEnd.set(trip.endDate.slice(0, 10));
        // Start on the first day, so the calendar opens on the trip's month
        const dateControl = this.expenseForm.controls.date;
        if (!dateControl.value) dateControl.setValue(this.tripStart());
        dateControl.updateValueAndValidity();
      },
      error: (err: Error) => this.saveError.set(err.message),
    });

    // The people on this trip, for the "Paid by" drop-down
    this.participantService.getParticipants(this.tripId()).subscribe({
      next: (people) => {
        this.people.set(people);
        this.peopleLoaded.set(true);
      },
      error: (err: Error) => this.saveError.set(err.message),
    });
  }

  onSubmit(): void {
    if (this.expenseForm.invalid) {
      this.expenseForm.markAllAsTouched();
      return;
    }

    const { description, amount, category, paidBy, date } = this.expenseForm.getRawValue();
    const expense: CreateExpenseDto = {
      description,
      category,
      paidBy,
      date,
      // The user types euro (25.50); the API wants cents (2550).
      // Math.round fixes numbers like 19.99 * 100 = 1998.9999999
      amount: Math.round((amount ?? 0) * 100),
    };

    this.saving.set(true);
    this.saveError.set(null);
    this.expenseForm.disable();

    this.expenseService.addExpense(this.tripId(), expense).subscribe({
      next: (saved) => {
        this.notify.success(`${saved.description} saved`);
        this.router.navigate(['/trips', this.tripId()]);
      },
      error: (err: Error) => {
        this.saveError.set(err.message);
        this.saving.set(false);
        this.expenseForm.enable();
      },
    });
  }
}