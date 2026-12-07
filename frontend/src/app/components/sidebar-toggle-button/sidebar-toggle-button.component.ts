import { Component, inject, input, output } from '@angular/core'
import { BreakpointService } from '../../services/breakpoint.service'
import { MatIconModule } from '@angular/material/icon'
import { MatButtonModule } from '@angular/material/button'

@Component({
  selector: 'app-sidebar-toggle-button',
  imports: [MatIconModule, MatButtonModule],
  templateUrl: './sidebar-toggle-button.component.html',
  styleUrl: './sidebar-toggle-button.component.scss',
})
export class SidebarToggleButtonComponent {
  protected readonly breakpointService = inject(BreakpointService)

  readonly opened = input.required<boolean>()
  readonly side = input<'right' | 'left'>('right')
  readonly toggle = output()
}
