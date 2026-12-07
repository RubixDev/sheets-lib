import { Component, inject, input } from '@angular/core'
import { ScoreService } from '../../services/score.service'
import { combineLatest, map } from 'rxjs'
import { toObservable } from '@angular/core/rxjs-interop'
import { AsyncPipe } from '@angular/common'
import { ScorePlayerComponent } from '../score-player/score-player.component'
import { MatSidenavModule } from '@angular/material/sidenav'
import { BreakpointService } from '../../services/breakpoint.service'
import { ScoreSidebarComponent } from '../score-sidebar/score-sidebar.component'

@Component({
  selector: 'app-score-page',
  imports: [AsyncPipe, ScorePlayerComponent, MatSidenavModule, ScoreSidebarComponent],
  templateUrl: './score-page.component.html',
  styleUrl: './score-page.component.scss',
})
export class ScorePageComponent {
  private readonly scoreService = inject(ScoreService)
  protected readonly breakpointService = inject(BreakpointService)

  readonly id = input.required<string>()

  protected readonly score$ = combineLatest({
    id: toObservable(this.id),
    scores: this.scoreService.scores$,
  }).pipe(map(({ id, scores }) => scores[id]))
}
