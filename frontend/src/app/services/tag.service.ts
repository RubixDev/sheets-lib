import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { map, Observable, shareReplay, startWith, Subject, switchMap, tap } from 'rxjs'
import { Tag, TagMap } from '../model/tag.model'
import * as z from 'zod'

@Injectable({ providedIn: 'root' })
export class TagService {
  private readonly http = inject(HttpClient)

  private readonly reloadTags$ = new Subject<void>()
  readonly tags$: Observable<TagMap> = this.reloadTags$.pipe(
    startWith(undefined),
    switchMap(() => this.http.get('/api/tag')),
    map(tags => TagMap.parse(tags)),
    shareReplay(1),
  )

  reloadTags() {
    this.reloadTags$.next()
  }

  create$(request: Tag): Observable<string> {
    return this.http.post('/api/tag', Tag.encode(request)).pipe(
      map(id => z.string().parse(id)),
      tap(() => this.reloadTags()),
    )
  }

  updateAll$(request: TagMap): Observable<void> {
    return this.http
      .put<void>('/api/tag', TagMap.encode(request))
      .pipe(tap(() => this.reloadTags()))
  }

  get$(id: string): Observable<Tag> {
    return this.http.get(`/api/tag/${id}`).pipe(map(tag => Tag.parse(tag)))
  }

  update$(id: string, request: Tag): Observable<void> {
    return this.http
      .put<void>(`/api/tag/${id}`, Tag.encode(request))
      .pipe(tap(() => this.reloadTags()))
  }

  delete$(id: string): Observable<void> {
    return this.http.delete<void>(`/api/tag/${id}`).pipe(tap(() => this.reloadTags()))
  }
}
