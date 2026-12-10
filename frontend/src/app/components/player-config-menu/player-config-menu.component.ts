import { OverlayModule } from '@angular/cdk/overlay';
import { Component,  linkedSignal,  signal,  } from '@angular/core'
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {  MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-player-config-menu',
  imports: [MatButtonModule,MatIconModule, MatCardModule, OverlayModule],
  templateUrl: './player-config-menu.component.html',
  styleUrl: './player-config-menu.component.scss',
})
export class PlayerConfigMenuComponent {
  protected readonly open = signal(false)
  protected readonly closing = linkedSignal(() => this.open() && false as boolean)

  protected toggle() {
    if (this.open()) {
      this.close()
    } else {
      this.open.set(true)
    }
  }

  protected close() {
    this.closing.set(true)
    setTimeout(() => this.open.set(false), 125)
  }
}
