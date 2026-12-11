import { Component, computed, HostListener, inject, input, OnDestroy, signal } from '@angular/core'
import { ScorePagesViewComponent } from '../score-pages-view/score-pages-view.component'
import { MuseScore } from '../../model/score.model'
import { Howl } from 'howler'
import { MatTabsModule } from '@angular/material/tabs'
import { MatToolbarModule } from '@angular/material/toolbar'
import { ScorePdfViewComponent } from '../score-pdf-view/score-pdf-view.component'
import { ScoreLyricsViewComponent } from '../score-lyrics-view/score-lyrics-view.component'
import { proxySignal, queryParams } from '@signality/core'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatSliderModule } from '@angular/material/slider'
import { FormsModule } from '@angular/forms'
import { Location } from '@angular/common'
import { BreakpointService } from '../../services/breakpoint.service'
import { ScoreMidiViewComponent } from '../score-midi-view/score-midi-view.component'
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'

const TAB_NAMES = ['live', 'pdf', 'midi', 'lyrics']

@Component({
  selector: 'app-score-player',
  imports: [
    ScorePagesViewComponent,
    ScorePdfViewComponent,
    ScoreMidiViewComponent,
    ScoreLyricsViewComponent,
    MatTabsModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatSliderModule,
    MatProgressSpinnerModule,
    FormsModule,
  ],
  templateUrl: './score-player.component.html',
  styleUrl: './score-player.component.scss',
})
export class ScorePlayerComponent implements OnDestroy {
  protected readonly breakpointService = inject(BreakpointService)
  protected readonly location = inject(Location)

  readonly id = input.required<string>()
  readonly scoreDetails = input.required<MuseScore>()

  private readonly query = queryParams<{ tab?: string }>({ replaceUrl: true })
  protected readonly activeTab = proxySignal<{ tab?: string }, number>(this.query, {
    get: params => TAB_NAMES.indexOf(params().tab ?? TAB_NAMES[0]),
    set: (tab, params) => params.update(p => ({ ...p, tab: TAB_NAMES[tab] })),
  })

  protected readonly sound = computed(
    () =>
      new Howl({
        src: [`/api/file/${this.id()}.aac`],
        // html5: true, // streaming seems to introduce syncing issues (also with native web audio api)
        onplay: () => this.playing.set(true),
        onpause: () => this.playing.set(false),
        onstop: () => this.playing.set(false),
        onend: () => this.playing.set(false),
        onload: () => this.duration.set(this.sound().duration()),
      }),
  )
  protected readonly playing = signal(false)
  protected readonly duration = signal(0)
  protected readonly progress = signal<number | undefined>(undefined)

  constructor() {
    requestAnimationFrame(() => this.updateProgress())
  }

  ngOnDestroy() {
    this.sound().stop()
  }

  private updateProgress() {
    const sound = this.sound()
    if (sound.state() === 'loaded' && sound.playing()) {
      this.progress.set(sound.seek())
    }

    requestAnimationFrame(() => this.updateProgress())
  }

  protected togglePlayback() {
    if (this.sound().playing()) {
      this.sound().pause()
    } else {
      this.sound().play()
    }
  }

  protected formatDuration(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
      .toString()
      .padStart(2, '0')}`
  }

  @HostListener('document:keydown', ['$event'])
  onKeyPress(event: KeyboardEvent) {
    if (event.key === ' ' || event.code === 'Space') {
      event.preventDefault()
      this.togglePlayback()
    }
  }
}
