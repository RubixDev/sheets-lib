import { Component, inject, signal } from '@angular/core'
import { CommonSidebarComponent } from '../common-sidebar/common-sidebar.component'
import { MatExpansionModule } from '@angular/material/expansion'
import { Tag, TAG_CATEGORIES, TAG_ICONS, TagCategory } from '../../model/tag.model'
import { MatIconModule } from '@angular/material/icon'
import { MatListModule } from '@angular/material/list'
import { TagService } from '../../services/tag.service'
import { TagComponent } from '../tag/tag.component'
import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop'
import { MatButtonModule } from '@angular/material/button'
import { toSignal } from '@angular/core/rxjs-interop'
import { finalize, map } from 'rxjs'
import { MatDialog } from '@angular/material/dialog'
import { EditTagDialogComponent } from '../edit-tag-dialog/edit-tag-dialog.component'

@Component({
  selector: 'app-tags-page',
  imports: [
    CommonSidebarComponent,
    TagComponent,
    MatExpansionModule,
    MatIconModule,
    MatListModule,
    MatButtonModule,
    CdkDrag,
    CdkDropList,
  ],
  templateUrl: './tags-page.component.html',
  styleUrl: './tags-page.component.scss',
})
export class TagsPageComponent {
  protected readonly TAG_CATEGORIES = TAG_CATEGORIES
  protected readonly TAG_ICONS = TAG_ICONS

  private readonly tagService = inject(TagService)
  private readonly dialog = inject(MatDialog)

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

  protected reorder(category: TagCategory, tags: CdkDragDrop<Tag[]>) {
    this.loading.set(true)
    const tagOrder = this.sortedTags().filter(tag => tag.category === category)
    moveItemInArray(tagOrder, tags.previousIndex, tags.currentIndex)
    const updatedTags = Object.fromEntries(
      tagOrder.map((tag, idx) => [tag.id, { ...tag, sort: tagOrder.length - idx }]),
    )
    // TODO: make the flickering go away by temporarily modifying local state
    this.tagService
      .updateAll$(updatedTags)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe()
  }

  protected editTag(tag: Tag & { id: string }) {
    this.dialog.open(EditTagDialogComponent, { data: { tag } })
  }

  protected createTag() {
    this.dialog.open(EditTagDialogComponent, { data: {} })
  }
}
