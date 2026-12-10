import {
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  Signal,
  signal,
  viewChild,
} from '@angular/core'
import { MuseScore } from '../../model/score.model'
import { toObservable, toSignal } from '@angular/core/rxjs-interop'
import { combineLatest, map, shareReplay, switchMap } from 'rxjs'
import { Midi } from '@tonejs/midi'
import { NgTemplateOutlet } from '@angular/common'
import { resizeObserver } from '@signality/core'
import { PlayerConfigMenuComponent } from '../player-config-menu/player-config-menu.component'
import { MatSliderModule } from '@angular/material/slider'
import { FormsModule } from '@angular/forms'
import { MatListModule } from '@angular/material/list'
import { MatSlideToggleModule } from '@angular/material/slide-toggle'

const START_KEY = 21 // midi note for A0
const KEY_COUNT = 88
const PATTERN = '_-__-_-__-_-'.split('').map(key => key === '-')
const KEYS: typeof PATTERN = Array(Math.floor(KEY_COUNT / PATTERN.length) + 1)
  .fill(PATTERN)
  .flat()
  .slice(0, KEY_COUNT)

type Event = { time: number } & (
  { type: 'beat' } | { type: 'measure' } | { type: 'timesig-change'; timesig: string }
)

@Component({
  selector: 'app-score-midi-view',
  imports: [
    NgTemplateOutlet,
    PlayerConfigMenuComponent,
    MatSliderModule,
    MatListModule,
    MatSlideToggleModule,
    FormsModule,
  ],
  templateUrl: './score-midi-view.component.html',
  styleUrl: './score-midi-view.component.scss',
})
export class ScoreMidiViewComponent {
  readonly id = input.required<string>()
  readonly scoreDetails = input.required<MuseScore>()
  readonly playProgress = input<number>()
  readonly duration = input.required<number>()

  protected readonly TRACK_COLORS = [
    'lime',
    'royalblue',
    'red',
    'orange',
    'mediumpurple',
    'lightseagreen',
    'gold',
    'orchid',
  ]
  protected readonly KEY_HEIGHT = 70
  protected readonly BLACK_KEY_HEIGHT = 45
  protected readonly KEY_WIDTH = 10

  protected readonly midi$ = toObservable(this.id).pipe(
    switchMap(id => Midi.fromUrl(`/api/file/${id}.mid`)),
    shareReplay({ bufferSize: 1, refCount: true }),
  )

  protected readonly activeKeys = computed(() => {
    const progress = this.playProgress() ?? 0
    return this.selectedTracks().flatMap(track =>
      track.notes
        .filter(note => note.time <= progress && note.time + note.duration >= progress)
        .map(note => ({ note, color: this.TRACK_COLORS[track.idx % this.TRACK_COLORS.length] })),
    )
  })

  protected readonly events: Signal<Event[]> = toSignal(
    combineLatest({
      midi: this.midi$,
      duration: toObservable(this.duration),
    }).pipe(
      map(({ midi, duration }) => {
        const totalTicks = midi.header.secondsToTicks(duration + 10)
        return [
          ...midi.header.timeSignatures.map(
            timesig =>
              ({
                time: midi.header.ticksToSeconds(timesig.ticks),
                type: 'timesig-change',
                timesig: `${timesig.timeSignature[0]}/${timesig.timeSignature[1]}`,
              }) as Event,
          ),
          ...(function* () {
            let ticks = 0
            let beat = 0
            while (ticks <= totalTicks) {
              const sig = midi.header.timeSignatures
                .values()
                .filter(sig => sig.ticks <= ticks)
                .reduce((_, sig) => sig.timeSignature, [4, 4]) // last value of iterator, default 4/4

              yield {
                time: midi.header.ticksToSeconds(ticks),
                type: beat === 0 ? 'measure' : 'beat',
              } as Event

              if (++beat >= sig[0]) {
                beat = 0
              }

              ticks += (midi.header.ppq * 4) / sig[1]
            }
          })(),
        ]
      }),
    ),
    { initialValue: [] },
  )

  protected readonly keys = KEYS.map((isBlack, i) => ({
    offset: this.noteOffset(i + START_KEY),
    black: isBlack as boolean,
  }))

  protected readonly rawScale = signal(50)
  // logarithmic scale between 1/3 and 3 with 1 in the middle
  protected readonly scale = computed(() => (Math.pow(9, this.rawScale() / 100) * 120) / 3)
  private readonly svg = viewChild<ElementRef>('svg')
  protected readonly aspectRatio = signal(1)

  protected readonly tracks = toSignal(
    this.midi$.pipe(
      map(midi =>
        midi.tracks.sort(
          // always piano first
          (a, b) => Number(b.name.startsWith('Piano')) - Number(a.name.startsWith('Piano')),
        ),
      ),
    ),
    {
      initialValue: [],
    },
  )
  protected readonly selectedTracksIndices = linkedSignal(() => this.tracks().map((_, i) => i))
  protected readonly selectedTracks = computed(() =>
    this.selectedTracksIndices().map(idx => ({ idx, ...this.tracks()[idx] })),
  )
  protected readonly showMeasures = signal(true)

  constructor() {
    resizeObserver(this.svg, entries => {
      const rect = entries[0].borderBoxSize[0]
      this.aspectRatio.set(rect.inlineSize / rect.blockSize) // width / height
    })
  }

  protected noteOffset(note: number): number {
    const nKeys = KEYS.slice(0, note - START_KEY + 1)
    return (nKeys.filter(isBlack => !isBlack).length - 1) * 10 + (nKeys.at(-1) ? 7.5 : 0)
  }

  protected noteBlack(note: number): boolean {
    return KEYS.at(note - START_KEY) ?? false
  }

  protected activeColor(keyIndex: number): string | undefined {
    return this.activeKeys()
      .filter(key => key.note.midi === keyIndex + START_KEY)
      .sort((a, b) => b.note.ticks - a.note.ticks)
      .at(0)?.color
  }
}
