import { Component, input, signal } from '@angular/core'
import { MuseScore } from '../../model/score.model'
import { toObservable, toSignal } from '@angular/core/rxjs-interop'
import { combineLatest, map, switchMap } from 'rxjs'
import { Midi } from '@tonejs/midi'
import { AsyncPipe } from '@angular/common'

const START_KEY = 21 // midi note for A0
const KEY_COUNT = 88
const PATTERN = '_-__-_-__-_-'.split('').map(key => key === '-')
const KEYS: typeof PATTERN = Array(Math.floor(KEY_COUNT / PATTERN.length) + 1)
  .fill(PATTERN)
  .flat()
  .slice(0, KEY_COUNT)

@Component({
  selector: 'app-score-midi-view',
  imports: [AsyncPipe],
  templateUrl: './score-midi-view.component.html',
  styleUrl: './score-midi-view.component.scss',
})
export class ScoreMidiViewComponent {
  readonly id = input.required<string>()
  readonly scoreDetails = input.required<MuseScore>()
  readonly playProgress = input<number>()

  protected readonly TRACK_COLORS = [
    'lime',
    'royalblue',
    'red',
    'orange',
    'royalblue',
    'lime',
    'orange',
    'red',
  ]
  protected readonly KEY_HEIGHT = 70
  protected readonly BLACK_KEY_HEIGHT = 45
  protected readonly KEY_WIDTH = 10

  protected readonly midi$ = toObservable(this.id).pipe(
    switchMap(id => Midi.fromUrl(`/api/file/${id}.mid`)),
  )

  protected readonly activeKeys = toSignal(
    combineLatest({
      midi: this.midi$,
      progress: toObservable(this.playProgress).pipe(map(progress => progress ?? 0)),
    }).pipe(
      map(({ midi, progress }) =>
        midi.tracks.flatMap((track, i) =>
          track.notes
            .filter(note => note.time <= progress && note.time + note.duration >= progress)
            .map(note => ({
              note,
              color: this.TRACK_COLORS[i % this.TRACK_COLORS.length],
            })),
        ),
      ),
    ),
    { initialValue: [] },
  )

  protected readonly scale = signal(120)

  protected readonly keys = KEYS.map((isBlack, i) => ({
    offset: this.noteOffset(i + START_KEY),
    black: isBlack as boolean,
  }))

  protected noteOffset(note: number): number {
    const nKeys = KEYS.slice(0, note - START_KEY + 1)
    return nKeys.filter(isBlack => !isBlack).length * 10 + (nKeys.at(-1) ? 7.5 : 0)
  }

  protected noteBlack(note: number): boolean {
    return KEYS.at(note - START_KEY) ?? false
  }

  protected activeColor(keyIndex: number): string | undefined {
    return this.activeKeys()
      .filter(key => key.note.midi === keyIndex + START_KEY)
      .sort((a, b) => a.note.ticks - b.note.ticks)
      .at(0)?.color
  }
}
