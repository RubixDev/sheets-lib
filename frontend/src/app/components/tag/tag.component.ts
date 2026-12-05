import { Component, input } from '@angular/core'
import { MatIconModule } from '@angular/material/icon'

@Component({
  selector: 'app-tag',
  imports: [MatIconModule],
  templateUrl: './tag.component.html',
  styleUrl: './tag.component.scss',
})
export class TagComponent {
  readonly icon = input.required<string>()
  readonly name = input.required<string>()
  readonly color = input.required<[number, number, number]>()
}
