import { Component, inject, input, output } from '@angular/core'
import { SidebarToggleButtonComponent } from '../sidebar-toggle-button/sidebar-toggle-button.component'
import { MatDividerModule } from '@angular/material/divider'
import { Score } from '../../model/score.model'
import { TagComponent } from '../tag/tag.component'
import { TagService } from '../../services/tag.service'
import { AsyncPipe } from '@angular/common'
import { TAG_ICONS } from '../../model/tag.model'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatDialog } from '@angular/material/dialog'
import { ScoreDetailsEditDialogComponent } from '../score-details-edit-dialog/score-details-edit-dialog.component'

@Component({
  selector: 'app-score-sidebar',
  imports: [
    SidebarToggleButtonComponent,
    TagComponent,
    AsyncPipe,
    MatDividerModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './score-sidebar.component.html',
  styleUrl: './score-sidebar.component.scss',
})
export class ScoreSidebarComponent {
  protected readonly tagService = inject(TagService)
  protected readonly dialog = inject(MatDialog)

  readonly opened = input.required<boolean>()
  readonly score = input.required<Score & { id: string }>()
  readonly toggle = output()

  protected readonly TAG_ICONS = TAG_ICONS

  protected openEditDialog() {
    this.dialog.open(ScoreDetailsEditDialogComponent, {
      data: { id: this.score().id, score: this.score() },
    })
  }
}
