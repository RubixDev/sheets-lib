import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable, shareReplay, startWith, Subject, switchMap, tap } from 'rxjs'
import { CreateScoreRequest, Score, ScoreMap, UpdateScoreRequest } from '../model/score.model'
import * as z from 'zod'

@Injectable({ providedIn: 'root' })
export class ScoreService {
  private readonly http = inject(HttpClient)

  private readonly reloadScores$ = new Subject<void>()
  readonly scores$: Observable<ScoreMap> = this.reloadScores$.pipe(
    startWith(undefined),
    switchMap(() => this.http.get('/api/score')),
    map(scores => ScoreMap.parse(scores)),
    shareReplay(1),
  )

  reloadScores() {
    this.reloadScores$.next()
  }

  create$(request: CreateScoreRequest): Observable<string> {
    return this.http.post('/api/score', request).pipe(
      map(id => z.string().parse(id)),
      tap(() => this.reloadScores()),
    )
  }

  get$(id: string): Observable<Score> {
    return this.http.get(`/api/score/${id}`).pipe(map(score => Score.parse(score)))
  }

  update$(id: string, request: UpdateScoreRequest): Observable<Score> {
    return this.http.patch(`/api/score/${id}`, request).pipe(
      map(score => Score.parse(score)),
      tap(() => this.reloadScores()),
    )
  }

  delete$(id: string): Observable<void> {
    return this.http.delete<void>(`/api/score/${id}`).pipe(tap(() => this.reloadScores()))
  }

  getParts$(id: string): Observable<string[]> {
    return this.http
      .get(`/api/score/${id}/parts`)
      .pipe(map(parts => z.array(z.string()).parse(parts)))
  }
}
