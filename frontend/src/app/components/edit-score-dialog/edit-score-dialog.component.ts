import { Component, inject, signal } from '@angular/core'
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog'
import { CreateScoreRequest, Score, UpdateScoreRequest } from '../../model/score.model'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatFormFieldModule } from '@angular/material/form-field'
import { disabled, form, FormField, required } from '@angular/forms/signals'
import { MatInputModule } from '@angular/material/input'
import { MatDividerModule } from '@angular/material/divider'
import { ScoreService } from '../../services/score.service'
import { TagService } from '../../services/tag.service'
import { MatListModule } from '@angular/material/list'
import { TAG_CATEGORIES, TAG_ICONS, TagCategory } from '../../model/tag.model'
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop'
import { AsyncPipe } from '@angular/common'
import { TagComponent } from '../tag/tag.component'
import { map, tap } from 'rxjs'
import { Router } from '@angular/router'

interface FormData {
  title: string
  source: string
  tags: Record<TagCategory, string[]>
}

@Component({
  selector: 'app-edit-score-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDividerModule,
    MatListModule,
    FormField,
    AsyncPipe,
    TagComponent,
  ],
  templateUrl: './edit-score-dialog.component.html',
  styleUrl: './edit-score-dialog.component.scss',
})
export class EditScoreDialogComponent {
  private readonly dialogRef = inject(MatDialogRef)
  protected readonly data = inject<{ score?: Score & { id: string } }>(MAT_DIALOG_DATA)
  private readonly scoreService = inject(ScoreService)
  private readonly tagService = inject(TagService)
  protected readonly router = inject(Router)

  protected readonly TAG_CATEGORIES = TAG_CATEGORIES
  protected readonly TAG_ICONS = TAG_ICONS
  protected readonly Object = Object

  protected readonly formData = signal<FormData>({
    title: this.data.score?.title ?? '',
    source: this.data.score?.source ?? '',
    tags: Object.fromEntries(TAG_CATEGORIES.map(cat => [cat, ['']])) as FormData['tags'],
  })
  protected readonly form = form(this.formData, path => {
    disabled(path.title, () => !!this.data.score?.details)
    required(path.title)
  })
  protected readonly loading = signal(false)

  protected readonly sortedTags = toSignal(
    this.tagService.tags$.pipe(
      map(tags =>
        Object.entries(tags)
          .map(([id, tag]) => ({ id, ...tag }))
          .sort((a, b) => b.sort - a.sort),
      ),
    ),
    { initialValue: [] },
  )

  constructor() {
    const score = this.data.score
    if (score) {
      this.tagService.tags$.pipe(takeUntilDestroyed()).subscribe(tags => {
        this.form
          .tags()
          .value.set(
            Object.fromEntries(
              TAG_CATEGORIES.map(cat => [
                cat,
                [score.tags.find(tag => tags[tag].category === cat) ?? ''],
              ]),
            ) as FormData['tags'],
          )
      })
    }
  }

  protected save(event: Event) {
    event.preventDefault()
    this.loading.set(true)

    const data = this.formData()
    const newScore: UpdateScoreRequest = {
      title: this.data.score?.details ? undefined : data.title,
      source: data.source || null,
      tags: Object.values(data.tags)
        .flat()
        .filter(tag => tag !== ''),
    }
    const request = this.data.score
      ? this.scoreService.update$(this.data.score.id, newScore).pipe(map(() => undefined))
      : this.scoreService.create$(newScore as CreateScoreRequest).pipe(
          tap(id => this.router.navigate(['/score', id])),
          map(() => undefined),
        )
    request.subscribe(() => this.dialogRef.close())
  }
}
