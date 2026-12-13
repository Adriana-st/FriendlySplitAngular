import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, startWith, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { TripService } from '../../services/trip.service';
import { TripCard } from '../../components/trip-card/trip-card';
import { LoadState, withLoadState } from '../../../../shared/load-state';
import { Trip } from '../../models/trip.model';

@Component({
  selector: 'app-trip-list',
  imports: [TripCard, RouterLink, ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatIconModule],
  templateUrl: './trip-list.html',
  styleUrl: './trip-list.scss',
})
export class TripList {
  private tripService = inject(TripService);

  // The search box (maxlength="80" in the template matches the API's limit for ?destination=)
  readonly search = new FormControl('', { nonNullable: true });

  readonly initial: LoadState<Trip[]> = { status: 'loading' };

  // Every time the text changes, ask the API again with ?destination=<text>
  state = toSignal(
    this.search.valueChanges.pipe(
      startWith(''),        // load all trips when the page opens
      debounceTime(300),    // wait until the user stops typing for 300 ms, so we don't send a request per letter
      distinctUntilChanged(), // no new request if the text did not really change
      switchMap((text) => withLoadState(this.tripService.getTrips(text))), // cancel the old request if a new one starts
    ),
    { initialValue: this.initial },
  );

  clearSearch(): void {
    this.search.setValue('');
  }
}
