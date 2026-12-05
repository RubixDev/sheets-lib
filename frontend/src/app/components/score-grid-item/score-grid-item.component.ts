import { Component, inject, input } from '@angular/core'
import { Score } from '../../model/score.model'
import { TAG_ICONS, TagCategory } from '../../model/tag.model'
import { toObservable } from '@angular/core/rxjs-interop'
import { combineLatest, map, shareReplay } from 'rxjs'
import { TagService } from '../../services/tag.service'
import { AsyncPipe } from '@angular/common'
import { TagComponent } from '../tag/tag.component'

@Component({
  selector: 'app-score-grid-item',
  imports: [AsyncPipe, TagComponent],
  templateUrl: './score-grid-item.component.html',
  styleUrl: './score-grid-item.component.scss',
})
export class ScoreGridItemComponent {
  private readonly tagService = inject(TagService)

  readonly id = input.required<string>()
  readonly score = input.required<Score>()
  readonly excludeTags = input<TagCategory>()

  protected readonly TAG_ICONS = TAG_ICONS

  protected readonly tags$ = combineLatest({
    score: toObservable(this.score),
    excludeTags: toObservable(this.excludeTags),
    tags: this.tagService.getAll$().pipe(shareReplay({ bufferSize: 1, refCount: true })),
  }).pipe(
    map(({ score, excludeTags, tags }) =>
      score.tags.map(id => ({ id, ...tags[id] })).filter(tag => tag.category !== excludeTags),
    ),
  )

  protected imgUrl(path: string, page: number = 1): string {
    const base = path.slice('scores/'.length, -'.mscz'.length)
    return `/api/file/${base}-${page}.png`
  }
}
