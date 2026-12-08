import { Component, computed, input, model } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { FormValueControl } from '@angular/forms/signals'
import { MatIconModule } from '@angular/material/icon'
import { proxySignal } from '@signality/core'

type Color = [number, number, number]

export function randomColor(): Color {
  return [
    Math.floor(Math.random() * 256),
    Math.floor(Math.random() * 256),
    Math.floor(Math.random() * 256),
  ]
}

@Component({
  selector: 'app-color-picker',
  imports: [MatIconModule, FormsModule],
  templateUrl: './color-picker.component.html',
  styleUrl: './color-picker.component.scss',
})
export class ColorPickerComponent implements FormValueControl<Color> {
  value = model(randomColor())

  readonly icon = input('colorize')
  readonly size = input('36px')

  protected readonly hexValue = proxySignal<Color, string>(this.value, {
    get: value =>
      `#${value()[0].toString(16).padStart(2, '0')}${value()[1].toString(16).padStart(2, '0')}${value()[2].toString(16).padStart(2, '0')}`,
    set: (v, value) =>
      value.set([
        parseInt(v.slice(1, 3), 16),
        parseInt(v.slice(3, 5), 16),
        parseInt(v.slice(5, 7), 16),
      ]),
  })

  protected readonly textColor = computed(() => {
    const bg = this.value()
    return (bg[0] * 299 + bg[1] * 587 + bg[2] * 114) / 1000 > 125 ? 'black' : 'white'
  })

  randomize() {
    this.value.set(randomColor())
  }
}
