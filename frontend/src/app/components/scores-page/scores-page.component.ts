import { Component, inject } from '@angular/core'
import { ScoreService } from '../../services/score.service'
import { map } from 'rxjs'
import { AsyncPipe } from '@angular/common'
import { MatTabsModule } from '@angular/material/tabs'
import { RouterModule } from '@angular/router'
import { ScoresSidebarComponent } from '../scores-sidebar/scores-sidebar.component'
import { CommonSidebarComponent } from '../common-sidebar/common-sidebar.component'

@Component({
  selector: 'app-scores-page',
  imports: [AsyncPipe, MatTabsModule, RouterModule, ScoresSidebarComponent, CommonSidebarComponent],
  templateUrl: './scores-page.component.html',
  styleUrl: './scores-page.component.scss',
})
export class ScoresPageComponent {
  private readonly scoreService = inject(ScoreService)

  protected readonly instruments$ = this.scoreService.scores$.pipe(
    map(scores =>
      [
        ...new Map(
          Object.values(scores)
            .flatMap(score => score.details?.instruments ?? [])
            .map(instrument => [instrument.id, instrument]),
        ).values(),
      ].sort((a, b) => a.name.localeCompare(b.name)),
    ),
  )
}
