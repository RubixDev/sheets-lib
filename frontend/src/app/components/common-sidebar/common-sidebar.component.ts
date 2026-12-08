import { Component, inject } from '@angular/core'
import { SidebarToggleButtonComponent } from '../sidebar-toggle-button/sidebar-toggle-button.component'
import { MatDividerModule } from '@angular/material/divider'
import { SyncButtonComponent } from '../sync-button/sync-button.component'
import { MatListModule } from '@angular/material/list'
import { RouterModule } from '@angular/router'
import { MatSidenavModule } from '@angular/material/sidenav'
import { BreakpointService } from '../../services/breakpoint.service'
import { MatIconModule } from '@angular/material/icon'
import { ThemePickerComponent } from '../theme-picker/theme-picker.component'

@Component({
  selector: 'app-common-sidebar',
  imports: [
    SidebarToggleButtonComponent,
    SyncButtonComponent,
    ThemePickerComponent,
    MatDividerModule,
    MatListModule,
    MatSidenavModule,
    MatIconModule,
    RouterModule,
  ],
  templateUrl: './common-sidebar.component.html',
  styleUrl: './common-sidebar.component.scss',
})
export class CommonSidebarComponent {
  protected readonly breakpointService = inject(BreakpointService)
}
