import { Component, inject, signal } from '@angular/core'
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog'
import { Score } from '../../model/score.model'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatFormFieldModule } from '@angular/material/form-field'
import { disabled, form, FormField } from '@angular/forms/signals'
import { MatInputModule } from '@angular/material/input'
import { MatDividerModule } from '@angular/material/divider'
import { ScoreService } from '../../services/score.service'
import { TagService } from '../../services/tag.service'
import { MatListModule } from '@angular/material/list'
import { TAG_CATEGORIES, TAG_ICONS, TagCategory } from '../../model/tag.model'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { AsyncPipe } from '@angular/common'
import { TagComponent } from '../tag/tag.component'

interface FormData {
  title: string
  source: string
  tags: Record<TagCategory, string[]>
}

@Component({
  selector: 'app-score-details-edit-dialog',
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
  templateUrl: './score-details-edit-dialog.component.html',
  styleUrl: './score-details-edit-dialog.component.scss',
})
export class ScoreDetailsEditDialogComponent {
  private readonly dialogRef = inject(MatDialogRef)
  protected readonly data = inject<{ id: string; score: Score }>(MAT_DIALOG_DATA)
  private readonly scoreService = inject(ScoreService)
  protected readonly tagService = inject(TagService)

  protected readonly TAG_CATEGORIES = TAG_CATEGORIES
  protected readonly TAG_ICONS = TAG_ICONS
  protected readonly Object = Object

  protected readonly formData = signal<FormData>({
    title: this.data.score.title,
    source: this.data.score.source || '',
    tags: Object.fromEntries(TAG_CATEGORIES.map(cat => [cat, ['']])) as FormData['tags'],
  })
  protected readonly form = form(this.formData, path => {
    disabled(path.title, () => !!this.data.score.details)
  })
  protected readonly loading = signal(false)

  constructor() {
    this.tagService.tags$.pipe(takeUntilDestroyed()).subscribe(tags => {
      this.form
        .tags()
        .value.set(
          Object.fromEntries(
            TAG_CATEGORIES.map(cat => [
              cat,
              [this.data.score.tags.find(tag => tags[tag].category === cat) ?? ''],
            ]),
          ) as FormData['tags'],
        )
    })
  }

  protected save(event: Event) {
    event.preventDefault()
    this.loading.set(true)

    const data = this.formData()
    this.scoreService
      .update$(this.data.id, {
        title: this.data.score.details ? undefined : data.title,
        source: data.source || null,
        tags: Object.values(data.tags)
          .flat()
          .filter(tag => tag !== ''),
      })
      .subscribe(() => this.dialogRef.close())
  }
}
