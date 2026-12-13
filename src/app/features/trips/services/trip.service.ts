import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Trip, CreateTripDto, UpdateTripDto } from '../models/trip.model';
import { TripBalances } from '../../balances/models/balances.model';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class TripService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUri}/trips`;

  // The API returns { data: [...], meta: {...} }, so we keep only data.
  // destination is optional: the API matches part of the name, ignoring case ("lis" finds "Lisbon").
  getTrips(destination = ''): Observable<Trip[]> {
    let params = new HttpParams().set('limit', 100);
    if (destination.trim() !== '') {
      params = params.set('destination', destination.trim()); // the API rejects an empty destination
    }
    return this.http
      .get<{ data: Trip[] }>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getTripById(id: string): Observable<Trip> {
    return this.http.get<Trip>(`${this.apiUrl}/${id}`);
  }

  addTrip(trip: CreateTripDto): Observable<Trip> {
    return this.http.post<Trip>(this.apiUrl, trip);
  }

  updateTrip(id: string, changes: UpdateTripDto): Observable<Trip> {
    return this.http.put<Trip>(`${this.apiUrl}/${id}`, changes);
  }

  deleteTrip(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Returns one object with the trip's total spent, balances, and settlements
  getBalances(tripId: string): Observable<TripBalances> {
    return this.http.get<TripBalances>(`${this.apiUrl}/${tripId}/balances`);
  }
}