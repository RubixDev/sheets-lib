import { Component, inject } from '@angular/core'
import { CommonSidebarComponent } from '../common-sidebar/common-sidebar.component'
import { ScoreGridComponent } from '../score-grid/score-grid.component'
import { ArchiveService } from '../../services/archive.service'
import { AsyncPipe } from '@angular/common'

@Component({
  selector: 'app-archive-page',
  imports: [CommonSidebarComponent, ScoreGridComponent, AsyncPipe],
  templateUrl: './archive-page.component.html',
  styleUrl: './archive-page.component.scss',
})
export class ArchivePageComponent {
  protected readonly archiveService = inject(ArchiveService)
}
