import { Component, inject } from '@angular/core'
import { MatButtonModule } from '@angular/material/button'
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'
import { SyncService } from '../../services/sync.service'
import { exhaustMap, map, startWith, Subject, tap } from 'rxjs'
import { AsyncPipe } from '@angular/common'
import { ScoreService } from '../../services/score.service'
import { MatIconModule } from '@angular/material/icon'

@Component({
  selector: 'app-sync-button',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, AsyncPipe],
  templateUrl: './sync-button.component.html',
  styleUrl: './sync-button.component.scss',
})
export class SyncButtonComponent {
  private readonly syncService = inject(SyncService)
  private readonly scoreService = inject(ScoreService)

  protected readonly startSync$ = new Subject<boolean>() // true to sync, false to just get info
  protected readonly sync$ = this.startSync$.pipe(
    startWith(false), // begin with join sync
    exhaustMap(sync =>
      (sync ? this.syncService.start$() : this.syncService.join$()).pipe(
        map(() => true), // true when sync complete
        tap(() => this.scoreService.reloadScores()), // refresh scores after sync
        startWith(false), // initially assume sync is running
      ),
    ),
  )
}
