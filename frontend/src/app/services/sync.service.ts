import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { Observable } from 'rxjs'

@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly http = inject(HttpClient)

  join$(): Observable<void> {
    return this.http.get<void>('/api/sync')
  }

  start$(): Observable<void> {
    return this.http.post<void>('/api/sync', null)
  }
}
