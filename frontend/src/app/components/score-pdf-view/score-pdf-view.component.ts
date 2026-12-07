import { Component, computed, inject, input } from '@angular/core'
import { DomSanitizer } from '@angular/platform-browser'
import * as z from 'zod'
import { MuseScore } from '../../model/score.model'
import { MatTabsModule } from '@angular/material/tabs'
import { toObservable, toSignal } from '@angular/core/rxjs-interop'
import { ScoreService } from '../../services/score.service'
import { switchMap } from 'rxjs'

@Component({
  selector: 'app-score-pdf-view',
  imports: [MatTabsModule],
  templateUrl: './score-pdf-view.component.html',
  styleUrl: './score-pdf-view.component.scss',
})
export class ScorePdfViewComponent {
  private readonly sanitizer = inject(DomSanitizer)
  private readonly scoreService = inject(ScoreService)

  readonly id = input.required<string>()
  readonly scoreDetails = input.required<MuseScore>()

  protected readonly parts = toSignal(
    toObservable(this.id).pipe(switchMap(id => this.scoreService.getParts$(id))),
    { initialValue: [] },
  )
  protected readonly pdfUrl = computed(() =>
    // parse uuid with zod to disallow unwanted user input
    this.sanitizer.bypassSecurityTrustResourceUrl(`/api/file/${z.uuid().parse(this.id())}.pdf`),
  )
  protected readonly pdfParts = computed(() =>
    this.parts().map(part => ({
      name: part,
      url: this.sanitizer.bypassSecurityTrustResourceUrl(
        `/api/file/${z.uuid().parse(this.id())}.${part}.pdf`,
      ),
    })),
  )
}
