import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { CreateScoreRequest, Score, ScoreMap, UpdateScoreRequest } from '../model/score.model'
import * as z from 'zod'

@Injectable({ providedIn: 'root' })
export class ScoreService {
  private readonly http = inject(HttpClient)

  getAll$(): Observable<ScoreMap> {
    return this.http.get('/api/score').pipe(map(scores => ScoreMap.parse(scores)))
  }

  create$(request: CreateScoreRequest): Observable<string> {
    return this.http.post('/api/score', request).pipe(map(id => z.string().parse(id)))
  }

  get$(id: string): Observable<Score> {
    return this.http.get(`/api/score/${id}`).pipe(map(score => Score.parse(score)))
  }

  update$(id: string, request: UpdateScoreRequest): Observable<Score> {
    return this.http.patch(`/api/score/${id}`, request).pipe(map(score => Score.parse(score)))
  }
}
