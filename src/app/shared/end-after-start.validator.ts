import { AbstractControl, ValidationErrors } from '@angular/forms';

// Group validator: checks two fields together, so it goes on the form group, not on one field.
export function endNotBeforeStart(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;
  if (!start || !end) return null; 

  // Dates are "YYYY-MM-DD" strings, so comparing them as text gives the right order
  return end < start ? { endBeforeStart: true } : null;
}
