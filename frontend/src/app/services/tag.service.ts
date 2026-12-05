import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable } from 'rxjs'
import { Tag, TagMap } from '../model/tag.model'
import * as z from 'zod'

@Injectable({ providedIn: 'root' })
export class TagService {
  private readonly http = inject(HttpClient)

  getAll$(): Observable<TagMap> {
    return this.http.get('/api/tag').pipe(map(tags => TagMap.parse(tags)))
  }

  create$(request: Tag): Observable<string> {
    return this.http.post('/api/tag', Tag.encode(request)).pipe(map(id => z.string().parse(id)))
  }

  get$(id: string): Observable<Tag> {
    return this.http.get(`/api/tag/${id}`).pipe(map(tag => Tag.parse(tag)))
  }

  update$(id: string, request: Tag): Observable<void> {
    return this.http.put<void>(`/api/tag/${id}`, Tag.encode(request))
  }

  delete$(id: string): Observable<void> {
    return this.http.delete<void>(`/api/tag/${id}`)
  }
}
