import { Component, inject } from '@angular/core'
import { ScoreService } from '../../services/score.service'
import { map, shareReplay } from 'rxjs'
import { AsyncPipe } from '@angular/common'
import { MatTabsModule } from '@angular/material/tabs'
import { RouterModule } from '@angular/router'
import { MatSidenavModule } from '@angular/material/sidenav'
import { ScoresSidebarComponent } from '../scores-sidebar/scores-sidebar.component'
import { BreakpointObserver } from '@angular/cdk/layout'
import { toSignal } from '@angular/core/rxjs-interop'

@Component({
  selector: 'app-scores-page',
  imports: [AsyncPipe, MatTabsModule, RouterModule, MatSidenavModule, ScoresSidebarComponent],
  templateUrl: './scores-page.component.html',
  styleUrl: './scores-page.component.scss',
})
export class ScoresPageComponent {
  private readonly scoreService = inject(ScoreService)
  private readonly breakpointObserver = inject(BreakpointObserver)

  protected readonly isMobile = toSignal(
    this.breakpointObserver.observe('(max-width: 62rem)').pipe(map(state => state.matches)),
    { initialValue: true },
  )

  protected readonly instruments$ = this.scoreService.getAll$().pipe(
    map(scores => [
      ...new Map(
        Object.values(scores)
          .flatMap(score => score.details?.instruments ?? [])
          .map(instrument => [instrument.id, instrument]),
      ).values(),
    ]),
    shareReplay({ bufferSize: 1, refCount: true }),
  )
}
