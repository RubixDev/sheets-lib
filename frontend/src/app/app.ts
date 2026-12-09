import { Component } from '@angular/core'
import { RouterOutlet } from '@angular/router'

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  constructor() {
    // load color scheme from local storage
    document.querySelector('body')!.style.colorScheme =
      window.localStorage.getItem('theme') ?? 'light dark'
  }
}
