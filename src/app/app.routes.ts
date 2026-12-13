import { Routes } from '@angular/router';
import { TripList } from './features/trips/pages/trip-list/trip-list';
import { TripDetails } from './features/trips/pages/trip-details/trip-details';
import { TripForm } from './features/trips/pages/trip-form/trip-form';
import { ParticipantForm } from './features/participants/pages/participant-form/participant-form';
import { ExpenseForm } from './features/expenses/pages/expense-form/expense-form';
import { Balances } from './features/balances/pages/balances/balances';
import { Login } from './features/auth/pages/login/login';
import { Register } from './features/auth/pages/register/register';
import { authGuard } from './core/auth/auth-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'trips', pathMatch: 'full' },
  { path: 'trips', component: TripList, canActivate: [authGuard] },
  { path: 'trips/new', component: TripForm, canActivate: [authGuard] },
  { path: 'trips/:id', component: TripDetails, canActivate: [authGuard] },
  { path: 'trips/:id/edit', component: TripForm, canActivate: [authGuard] },
  { path: 'trips/:id/balances', component: Balances, canActivate: [authGuard] },
  { path: 'trips/:tripId/participants/new', component: ParticipantForm, canActivate: [authGuard] },
  { path: 'trips/:tripId/participants/:participantId/edit', component: ParticipantForm, canActivate: [authGuard] },
  { path: 'trips/:tripId/expenses/new', component: ExpenseForm, canActivate: [authGuard] },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
];