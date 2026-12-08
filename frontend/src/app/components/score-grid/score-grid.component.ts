import { Component, computed, input } from '@angular/core'
import { ScoreMap } from '../../model/score.model'
import { ScoreGridItemComponent } from '../score-grid-item/score-grid-item.component'
import { TagCategory } from '../../model/tag.model'

@Component({
  selector: 'app-score-grid',
  imports: [ScoreGridItemComponent],
  templateUrl: './score-grid.component.html',
  styleUrl: './score-grid.component.scss',
})
export class ScoreGridComponent {
  readonly scores = input.required<ScoreMap>()
  readonly excludeTags = input<TagCategory>()
  readonly archive = input(false)

  protected readonly sortedScores = computed(() =>
    Object.entries(this.scores())
      .map(([id, score]) => ({ id, ...score }))
      .sort((a, b) => a.title.localeCompare(b.title)),
  )
}
