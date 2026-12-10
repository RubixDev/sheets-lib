import { Component, computed, inject, input } from '@angular/core'
import { Score } from '../../model/score.model'
import { TAG_ICONS, TagCategory } from '../../model/tag.model'
import { toObservable, toSignal } from '@angular/core/rxjs-interop'
import { combineLatest, interval, map, of, scan, startWith, Subject, switchMap, timer } from 'rxjs'
import { TagService } from '../../services/tag.service'
import { AsyncPipe, NgTemplateOutlet } from '@angular/common'
import { TagComponent } from '../tag/tag.component'
import { RouterModule } from '@angular/router'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { ArchiveService } from '../../services/archive.service'

@Component({
  selector: 'app-score-grid-item',
  imports: [
    AsyncPipe,
    TagComponent,
    RouterModule,
    NgTemplateOutlet,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './score-grid-item.component.html',
  styleUrl: './score-grid-item.component.scss',
})
export class ScoreGridItemComponent {
  private readonly tagService = inject(TagService)
  private readonly archiveService = inject(ArchiveService)

  readonly id = input.required<string>()
  readonly score = input.required<Score>()
  readonly excludeTags = input<TagCategory>()
  readonly archive = input(false)

  protected readonly TAG_ICONS = TAG_ICONS

  protected readonly pages = computed(() =>
    [...Array(this.score().details?.pages ?? 1).keys()].map(idx => idx + 1),
  )

  protected readonly hovering$ = new Subject<boolean>()
  protected readonly page = toSignal(
    this.hovering$.pipe(
      startWith(false),
      switchMap(hovering =>
        hovering
          ? interval(2000).pipe(
              scan((idx, _) => (idx + 1) % (this.score().details?.pages ?? 1), 0),
              map(idx => idx + 1),
            )
          : of(1),
      ),
    ),
    { initialValue: 1 },
  )

  protected readonly tags$ = combineLatest({
    score: toObservable(this.score),
    excludeTags: toObservable(this.excludeTags),
    tags: this.tagService.tags$,
  }).pipe(
    map(({ score, excludeTags, tags }) =>
      score.tags.map(id => ({ id, ...tags[id] })).filter(tag => tag.category !== excludeTags),
    ),
  )

  protected deleteArchived() {
    this.archiveService.delete$(this.id()).subscribe()
  }
}
