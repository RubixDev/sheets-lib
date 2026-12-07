import { Component, computed, input } from '@angular/core'

@Component({
  selector: 'app-score-lyrics-view',
  imports: [],
  templateUrl: './score-lyrics-view.component.html',
  styleUrl: './score-lyrics-view.component.scss',
})
export class ScoreLyricsViewComponent {
  readonly lyrics = input.required<string>()

  // TODO: think about using something like https://musescore.org/en/project/lyrics-and-chords-extractor
  protected readonly splitLyrics = computed(
    () =>
      this.lyrics()
        .split(/(?<!-)(?=\d+\.(?:-\d+\.)?)/)
        .flatMap(text => text.split('|/')), // custom 'new verse' marker for my own scores
  )
}
