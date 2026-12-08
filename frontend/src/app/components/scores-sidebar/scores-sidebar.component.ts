import { Component, inject } from '@angular/core'
import { MatIconModule } from '@angular/material/icon'
import { MatInputModule } from '@angular/material/input'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatDividerModule } from '@angular/material/divider'
import { MatListModule } from '@angular/material/list'
import { MatButtonModule } from '@angular/material/button'
import { FormsModule } from '@angular/forms'
import { proxySignal, queryParams } from '@signality/core'
import { TAG_CATEGORIES, TAG_ICONS, TagCategory } from '../../model/tag.model'
import { RouterModule } from '@angular/router'
import { MatDialog } from '@angular/material/dialog'
import { EditScoreDialogComponent } from '../edit-score-dialog/edit-score-dialog.component'

export type QueryParams = { q?: string; categorize?: TagCategory }

@Component({
  selector: 'app-scores-sidebar',
  imports: [
    MatInputModule,
    MatFormFieldModule,
    MatIconModule,
    MatDividerModule,
    MatListModule,
    MatButtonModule,
    FormsModule,
    RouterModule,
  ],
  templateUrl: './scores-sidebar.component.html',
  styleUrl: './scores-sidebar.component.scss',
})
export class ScoresSidebarComponent {
  protected readonly TAG_CATEGORIES = TAG_CATEGORIES
  protected readonly TAG_ICONS = TAG_ICONS

  private readonly dialog = inject(MatDialog)

  private readonly query = queryParams<QueryParams>({ replaceUrl: true })
  protected readonly search = proxySignal<QueryParams, string>(this.query, {
    get: params => params().q ?? '',
    set: (v, params) => params.update(p => ({ ...p, q: v || undefined })),
  })
  protected readonly category = proxySignal<QueryParams, TagCategory | ''>(this.query, {
    get: params => params().categorize ?? '',
    set: (v, params) => params.update(p => ({ ...p, categorize: v || undefined })),
  })

  protected createPlaceholder() {
    this.dialog.open(EditScoreDialogComponent, { data: {} })
  }
}
