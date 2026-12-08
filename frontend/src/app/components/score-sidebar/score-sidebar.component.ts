import { Component, inject, input, output } from '@angular/core'
import { SidebarToggleButtonComponent } from '../sidebar-toggle-button/sidebar-toggle-button.component'
import { MatDividerModule } from '@angular/material/divider'
import { Score } from '../../model/score.model'
import { TagComponent } from '../tag/tag.component'
import { TagService } from '../../services/tag.service'
import { AsyncPipe, Location } from '@angular/common'
import { TAG_ICONS } from '../../model/tag.model'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { MatDialog } from '@angular/material/dialog'
import { EditScoreDialogComponent } from '../edit-score-dialog/edit-score-dialog.component'
import { ScoreService } from '../../services/score.service'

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
  protected readonly scoreService = inject(ScoreService)
  protected readonly dialog = inject(MatDialog)
  protected readonly location = inject(Location)

  readonly opened = input.required<boolean>()
  readonly score = input.required<Score & { id: string }>()
  readonly toggle = output()

  protected readonly TAG_ICONS = TAG_ICONS

  protected openEditDialog() {
    this.dialog.open(EditScoreDialogComponent, {
      data: { score: this.score() },
    })
  }

  protected deletePlaceholder() {
    this.scoreService.delete$(this.score().id).subscribe(() => this.location.back())
  }
}
