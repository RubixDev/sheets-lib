import {
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { MuseScore } from '../../model/score.model'
import { combineLatest, combineLatestWith, forkJoin, map, shareReplay, switchMap } from 'rxjs'
import { toObservable, toSignal } from '@angular/core/rxjs-interop'
import { HttpClient } from '@angular/common/http'
import { AsyncPipe } from '@angular/common'
import { DomSanitizer } from '@angular/platform-browser'
import { PlayerConfigMenuComponent } from '../player-config-menu/player-config-menu.component'
import { MatSlideToggleModule } from '@angular/material/slide-toggle'
import { FormsModule } from '@angular/forms'
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'

interface PosInfo {
  events: {
    id: number
    time: number
  }[]
  elements: {
    id: number
    pos: Vec2
    size: Vec2
    page: number
  }[]
}

interface Vec2 {
  x: number
  y: number
}

export function parsePosInfo(posXml: string): PosInfo {
  const xml = new DOMParser().parseFromString(posXml, 'application/xml')
  const DPI = 50 // we export images with DPI 50 in the backend
  const POS_SCALE = DPI / 100
  return {
    events: [...xml.querySelectorAll('event')].map(event => ({
      id: Number(event.getAttribute('elid')),
      time: Number(event.getAttribute('position')) / 1000,
    })),
    elements: [...xml.querySelectorAll('element')].map(elem => ({
      id: Number(elem.getAttribute('id')),
      pos: {
        x: Number(elem.getAttribute('x')) / POS_SCALE,
        y: Number(elem.getAttribute('y')) / POS_SCALE,
      },
      size: {
        x: Number(elem.getAttribute('sx')) / POS_SCALE,
        y: Number(elem.getAttribute('sy')) / POS_SCALE,
      },
      page: Number(elem.getAttribute('page')),
    })),
  }
}

@Component({
  selector: 'app-score-pages-view',
  imports: [
    AsyncPipe,
    PlayerConfigMenuComponent,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    FormsModule,
  ],
  templateUrl: './score-pages-view.component.html',
  styleUrl: './score-pages-view.component.scss',
})
export class ScorePagesViewComponent {
  private readonly http = inject(HttpClient)
  private readonly sanitizer = inject(DomSanitizer)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  readonly id = input.required<string>()
  readonly scoreDetails = input.required<MuseScore>()
  readonly playProgress = input<number>()
  readonly playing = input(false)
  readonly seek = output<number>()

  private readonly playbackStrip = viewChild<ElementRef<SVGRectElement>>('playbackStrip')

  protected readonly autoScroll = signal(true)

  protected readonly pages$ = combineLatest({
    id: toObservable(this.id),
    details: toObservable(this.scoreDetails),
  }).pipe(
    switchMap(({ id, details }) =>
      forkJoin(
        [...Array(details.pages).keys()].map(idx =>
          this.http.get(`/api/file/${id}.${idx + 1}.svg`, { responseType: 'text' }),
        ),
      ),
    ),
    map(svgs =>
      svgs.map(svg => {
        const vdoc = new DOMParser().parseFromString(svg, 'image/svg+xml')
        vdoc.querySelector('desc + path[fill="#ffffff"]')?.remove()
        const svgElem = vdoc.querySelector('svg')!
        return {
          viewBox: svgElem.getAttribute('viewBox'),
          html: this.sanitizer.bypassSecurityTrustHtml(svgElem.innerHTML),
        }
      }),
    ),
  )

  // clickable measures to jump playback
  protected readonly measures$ = toObservable(this.id).pipe(
    switchMap(id => this.http.get(`/api/file/${id}.mpos`, { responseType: 'text' })),
    map(mpos => parsePosInfo(mpos)),
    shareReplay({ bufferSize: 1, refCount: true }),
  )
  // smaller segments for displaying playback progress
  // TODO: maybe interpolate player line
  protected readonly currentSegment = toSignal(
    toObservable(this.id).pipe(
      switchMap(id => this.http.get(`/api/file/${id}.spos`, { responseType: 'text' })),
      map(spos => parsePosInfo(spos)),
      combineLatestWith(toObservable(this.playProgress)),
      map(([segments, progress]) => {
        // find segment at current playback pos
        const segmentId = segments.events
          .filter(event => progress !== undefined && event.time <= progress)
          .at(-1)?.id
        return segments.elements.find(elem => elem.id === segmentId)
      }),
    ),
  )

  constructor() {
    effect(() => {
      this.currentSegment() // re-run effect whenever strip changes
      if (!this.autoScroll()) return
      // the strip element lags behind the currentSegment signal
      requestAnimationFrame(() => {
        const strip = this.playbackStrip()?.nativeElement
        if (!strip) return
        const host = this.host.nativeElement
        const stripRect = strip.getBoundingClientRect()
        const hostRect = host.getBoundingClientRect()
        const PADDING = 50 // padding in pixels to keep on top and bottom
        if (
          stripRect.top < hostRect.top + PADDING ||
          stripRect.bottom > hostRect.bottom - PADDING
        ) {
          strip.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      })
    })
  }

  protected seekTo(events: PosInfo['events'], measureId: number) {
    // this always seeks to the first occurance of the measure.
    // in theory it would be possible to prompt the user which repeat to seek to
    this.seek.emit(events.find(event => event.id === measureId)?.time ?? 0)
  }
}
