import { BreakpointObserver } from '@angular/cdk/layout'
import { inject, Injectable } from '@angular/core'
import { toSignal } from '@angular/core/rxjs-interop'
import { map } from 'rxjs'

@Injectable({ providedIn: 'root' })
export class BreakpointService {
  private readonly breakpointObserver = inject(BreakpointObserver)

  readonly isMobile = toSignal(
    this.breakpointObserver.observe('(max-width: 62rem)').pipe(map(state => state.matches)),
    { initialValue: true },
  )
}
