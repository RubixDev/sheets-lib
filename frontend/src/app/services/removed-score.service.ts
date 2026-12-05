import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { Score, ScoreMap } from '../model/score.model'

@Injectable({ providedIn: 'root' })
export class RemovedScoreService {
  private readonly http = inject(HttpClient)

  getAll$(): Observable<ScoreMap> {
    return this.http.get('/api/removed-score').pipe(map(scores => ScoreMap.parse(scores)))
  }

  get$(id: string): Observable<Score> {
    return this.http.get(`/api/removed-score/${id}`).pipe(map(score => Score.parse(score)))
  }

  delete$(id: string): Observable<void> {
    return this.http.delete<void>(`/api/removed-score/${id}`)
  }
}
