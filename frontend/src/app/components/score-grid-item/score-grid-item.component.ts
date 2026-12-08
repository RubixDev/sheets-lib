import { Component, inject, input } from '@angular/core'
import { Score } from '../../model/score.model'
import { TAG_ICONS, TagCategory } from '../../model/tag.model'
import { toObservable } from '@angular/core/rxjs-interop'
import { combineLatest, map } from 'rxjs'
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
