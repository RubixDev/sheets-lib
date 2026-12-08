import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable, shareReplay, startWith, Subject, switchMap, tap } from 'rxjs'
import { Score, ScoreMap } from '../model/score.model'

@Injectable({ providedIn: 'root' })
export class ArchiveService {
  private readonly http = inject(HttpClient)

  private readonly reloadScores$ = new Subject<void>()
  readonly scores$: Observable<ScoreMap> = this.reloadScores$.pipe(
    startWith(undefined),
    switchMap(() => this.http.get('/api/archive')),
    map(scores => ScoreMap.parse(scores)),
    shareReplay(1),
  )

  reloadScores() {
    this.reloadScores$.next()
  }

  get$(id: string): Observable<Score> {
    return this.http.get(`/api/archive/${id}`).pipe(map(score => Score.parse(score)))
  }

  delete$(id: string): Observable<void> {
    return this.http.delete<void>(`/api/archive/${id}`).pipe(tap(() => this.reloadScores()))
  }
}
