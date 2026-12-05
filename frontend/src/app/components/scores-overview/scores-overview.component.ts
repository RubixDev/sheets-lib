import { Component, inject, input } from '@angular/core'
import { ScoreGridComponent } from '../score-grid/score-grid.component'
import { ScoreService } from '../../services/score.service'
import { combineLatest, map, shareReplay } from 'rxjs'
import { toObservable } from '@angular/core/rxjs-interop'
import { AsyncPipe } from '@angular/common'
import { Tag, TAG_ICONS } from '../../model/tag.model'
import { TagService } from '../../services/tag.service'
import { ScoreMap } from '../../model/score.model'
import { TagComponent } from '../tag/tag.component'
import { MatExpansionModule } from '@angular/material/expansion'
import { queryParams } from '@signality/core'
import { QueryParams } from '../scores-sidebar/scores-sidebar.component'

@Component({
  selector: 'app-scores-overview',
  imports: [ScoreGridComponent, AsyncPipe, TagComponent, MatExpansionModule],
  templateUrl: './scores-overview.component.html',
  styleUrl: './scores-overview.component.scss',
})
export class ScoresOverviewComponent {
  private readonly scoreService = inject(ScoreService)
  private readonly tagService = inject(TagService)

  readonly instrument = input<string>()

  private readonly query = queryParams<QueryParams>()

  private readonly tags$ = this.tagService
    .getAll$()
    .pipe(shareReplay({ bufferSize: 1, refCount: true }))

  protected readonly filteredScores$ = combineLatest({
    scores: this.scoreService.getAll$().pipe(shareReplay({ bufferSize: 1, refCount: true })),
    instrument: toObservable(this.instrument),
    query: toObservable(this.query),
    tags: this.tags$,
  }).pipe(
    map(({ scores, instrument, query, tags }) => {
      // filter all scores by instrument and search
      scores = Object.fromEntries(
        Object.entries(scores).filter(
          ([_, score]) =>
            (instrument === undefined ||
              score.details?.instruments?.some(i => i.id === instrument)) &&
            (query.q === undefined ||
              score.title.toLowerCase().includes(query.q.toLowerCase()) ||
              score.details?.subtitle?.toLowerCase()?.includes(query.q.toLowerCase()) ||
              score.details?.lyrics?.toLowerCase()?.includes(query.q.toLowerCase()) ||
              score.details?.composers?.some(name =>
                name.toLowerCase().includes(query.q?.toLowerCase() ?? ''),
              ) ||
              score.details?.lyricists?.some(name =>
                name.toLowerCase().includes(query.q?.toLowerCase() ?? ''),
              )),
        ),
      )
      // categorize filtered scores
      return Object.entries(scores)
        .map(
          ([id, score]) =>
            [
              score.tags
                .map(id => ({ id, ...tags[id], icon: TAG_ICONS[tags[id].category] }))
                .find(tag => tag.category === query.categorize) ?? {
                id: '',
                name: 'Uncategorized',
                color: [90, 40, 40],
                icon: 'question_mark',
                sort: -1,
              },
              id,
              score,
            ] as const,
        )
        .sort((a, b) => b[0].sort - a[0].sort)
        .reduce((acc, [tag, id, score]) => {
          const map = acc.get(tag.id)
          if (map !== undefined) {
            map[1][id] = score
          } else {
            acc.set(tag.id, [tag, { [id]: score }])
          }
          return acc
        }, new Map<string, [Pick<Tag, 'name' | 'color'> & { icon: string }, ScoreMap]>())
    }),
  )
}
