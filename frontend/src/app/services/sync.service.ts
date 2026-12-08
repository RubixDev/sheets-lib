import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { Observable, tap } from 'rxjs'
import { ScoreService } from './score.service'
import { ArchiveService } from './archive.service'

@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly http = inject(HttpClient)
  private readonly scoreService = inject(ScoreService)
  private readonly archiveService = inject(ArchiveService)

  join$(): Observable<void> {
    return this.http.get<void>('/api/sync').pipe(
      tap(() => {
        this.scoreService.reloadScores()
        this.archiveService.reloadScores()
      }),
    )
  }

  start$(): Observable<void> {
    return this.http.post<void>('/api/sync', null).pipe(
      tap(() => {
        this.scoreService.reloadScores()
        this.archiveService.reloadScores()
      }),
    )
  }
}
