import { Component, inject } from '@angular/core'
import { ScoreService } from '../../services/score.service'
import { map } from 'rxjs'
import { AsyncPipe } from '@angular/common'
import { MatTabsModule } from '@angular/material/tabs'
import { RouterModule } from '@angular/router'
import { MatSidenavModule } from '@angular/material/sidenav'
import { ScoresSidebarComponent } from '../scores-sidebar/scores-sidebar.component'
import { BreakpointService } from '../../services/breakpoint.service'

@Component({
  selector: 'app-scores-page',
  imports: [AsyncPipe, MatTabsModule, RouterModule, MatSidenavModule, ScoresSidebarComponent],
  templateUrl: './scores-page.component.html',
  styleUrl: './scores-page.component.scss',
})
export class ScoresPageComponent {
  private readonly scoreService = inject(ScoreService)
  protected readonly breakpointService = inject(BreakpointService)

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
