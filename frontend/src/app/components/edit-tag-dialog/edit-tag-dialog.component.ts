import { Component, inject, signal } from '@angular/core'
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog'
import { Tag, TAG_CATEGORIES, TAG_ICONS, TagCategory } from '../../model/tag.model'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { form, FormField, required } from '@angular/forms/signals'
import { MatInputModule } from '@angular/material/input'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatSelectModule } from '@angular/material/select'
import { ColorPickerComponent, randomColor } from '../color-picker/color-picker.component'
import { TagComponent } from '../tag/tag.component'
import { TagService } from '../../services/tag.service'
import { map } from 'rxjs'

type FormData = {
  category: TagCategory | ''
  name: string
  color: Tag['color']
}

@Component({
  selector: 'app-edit-tag-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    FormField,
    ColorPickerComponent,
    TagComponent,
  ],
  templateUrl: './edit-tag-dialog.component.html',
  styleUrl: './edit-tag-dialog.component.scss',
})
export class EditTagDialogComponent {
  protected readonly TAG_CATEGORIES = TAG_CATEGORIES
  protected readonly TAG_ICONS = TAG_ICONS

  protected readonly data = inject<{ tag?: Tag & { id: string } }>(MAT_DIALOG_DATA)
  private readonly dialogRef = inject(MatDialogRef)
  private readonly tagService = inject(TagService)

  protected readonly loading = signal(false)
  protected readonly formData = signal<FormData>({
    category: this.data.tag?.category ?? '',
    name: this.data.tag?.name ?? '',
    color: this.data.tag?.color ?? randomColor(),
  })
  protected readonly form = form(this.formData, path => {
    required(path.category)
    required(path.name)
  })

  protected save(event: Event) {
    event.preventDefault()
    this.loading.set(true)

    const data = this.formData()
    const newTag: Tag = {
      category: data.category || 'Book', // form validation ensures this is always set
      name: data.name,
      color: data.color,
      sort: this.data.tag?.sort ?? 0,
    }
    const request = this.data.tag
      ? this.tagService.update$(this.data.tag.id, newTag)
      : this.tagService.create$(newTag).pipe(map(() => undefined))
    request.subscribe(() => this.dialogRef.close())
  }

  protected delete() {
    this.loading.set(true)
    this.tagService.delete$(this.data.tag!.id).subscribe(() => this.dialogRef.close())
  }
}
