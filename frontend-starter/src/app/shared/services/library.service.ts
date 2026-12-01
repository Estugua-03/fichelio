import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Activity, Friendship, LibraryResource, RelationAction, RelationView, ResourceFields, SearchFilters, SearchPerson, Share } from '../models/library.model';
import { Page } from '../models/page.model';

@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);

  explore(filters: SearchFilters, limit = 9) {
    let params = new HttpParams().set('page', filters.page).set('limit', limit).set('sort', filters.sort);
    if (filters.q.trim()) params = params.set('q', filters.q.trim());
    if (filters.subject) params = params.set('subject', filters.subject);
    if (filters.kind) params = params.set('kind', filters.kind);
    return this.http.get<Page<LibraryResource>>('/api/resources', { params });
  }

  collection(view: 'mine' | 'shared', page: number, limit = 9) {
    return this.http.get<Page<LibraryResource>>(`/api/resources/${view}`, { params: { page, limit } });
  }

  resource(id: string) {
    return this.http.get<LibraryResource>(this.path(id));
  }

  upload(fields: ResourceFields, file: File) {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      data.set(key, Array.isArray(value) ? value.join(',') : value);
    }
    data.set('file', file);
    return this.http.post<LibraryResource>('/api/resources', data, { observe: 'events', reportProgress: true });
  }

  update(id: string, fields: ResourceFields) {
    return this.http.put<LibraryResource>(this.path(id), fields);
  }

  delete(id: string) {
    return this.http.delete<void>(this.path(id));
  }

  file(id: string, preview = false) {
    return this.http.get(`${this.path(id)}/file`, {
      responseType: 'blob', params: preview ? { preview: 1 } : {},
    });
  }

  relations(view: RelationView, page = 1, limit = 9) {
    return this.http.get<Page<Friendship>>('/api/friends', { params: { view, page, limit } });
  }

  people(q: string, page: number) {
    return this.http.get<Page<SearchPerson>>('/api/people', { params: { q: q.trim(), page } });
  }

  invite(userId: string) {
    return this.http.post<{ id: string }>('/api/friends', { userId });
  }

  relation(id: string, action: RelationAction) {
    return this.http.patch<void>(`/api/friends/${encodeURIComponent(id)}`, { action });
  }

  shares(id: string) {
    return this.http.get<Share[]>(`${this.path(id)}/shares`);
  }

  grant(id: string, userId: string) {
    return this.http.put<void>(this.sharePath(id, userId), {});
  }

  revoke(id: string, userId: string) {
    return this.http.delete<void>(this.sharePath(id, userId));
  }

  activity(page: number) {
    return this.http.get<Page<Activity>>('/api/activity', { params: { page, limit: 6 } });
  }

  private path(id: string) {
    return `/api/resources/${encodeURIComponent(id)}`;
  }

  private sharePath(id: string, userId: string) {
    return `${this.path(id)}/shares/${encodeURIComponent(userId)}`;
  }
}
