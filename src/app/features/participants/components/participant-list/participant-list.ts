import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Participant } from '../../models/participant.model';
import { ParticipantService } from '../../services/participant.service';
import { LoadState, withLoadState } from '../../../../shared/load-state';
import { NotifyService } from '../../../../core/services/notify.service';

@Component({
  selector: 'app-participant-list',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './participant-list.html',
  styleUrl: './participant-list.scss',
})
export class ParticipantList implements OnInit {
  private participantService = inject(ParticipantService);
  private notify = inject(NotifyService);

  readonly tripId = input.required<string>();

  readonly state = signal<LoadState<Participant[]>>({ status: 'loading' });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    withLoadState(this.participantService.getParticipants(this.tripId())).subscribe((result) =>
      this.state.set(result),
    );
  }

  deleteParticipant(person: Participant): void {
    if (!confirm(`Remove ${person.name} from this trip?`)) return;

    this.participantService.deleteParticipant(this.tripId(), person._id).subscribe({
      next: () => {
        this.notify.success(`${person.name} removed`);
        this.load();
      },
      error: (err: Error) => this.notify.error(err.message),
    });
  }
}