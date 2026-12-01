import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { convertToParamMap } from '@angular/router';
import { DEFAULT_FILTERS, ResourceFields } from '../models/library.model';
import { fileIssue, filterParams, readFilters } from '../utils/library';
import { LibraryService } from './library.service';

const fields: ResourceFields = {
  title: 'Fiche Angular', description: 'Les composants', kind: 'Fiche de révision',
  subject: 'Développement web', visibility: 'private', keywords: ['Angular', 'Signals'],
};

describe('Contrat Angular de la bibliothèque', () => {
  let api: LibraryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(LibraryService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('construit les paramètres d’URL et ignore ceux qui ne sont pas valides', () => {
    const filters = readFilters(convertToParamMap({ q: ' angular ', subject: 'Développement web', kind: 'INVALIDE', page: '0', sort: 'ancien' }));
    expect(filters).toEqual({ q: 'angular', subject: 'Développement web', kind: '', sort: 'ancien', page: 1 });
    expect(filterParams(filters)).toEqual({ q: 'angular', subject: 'Développement web', kind: null, sort: 'ancien', page: null });
    api.explore({ ...filters, kind: 'Cours', page: 2 }).subscribe();
    const req = http.expectOne(request => request.url === '/api/resources');
    expect(req.request.params.get('q')).toBe('angular');
    expect(req.request.params.get('subject')).toBe('Développement web');
    expect(req.request.params.get('kind')).toBe('Cours');
    expect(req.request.params.get('sort')).toBe('ancien');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ items: [], total: 0, page: 2, limit: 9, pages: 1 });
    api.explore(DEFAULT_FILTERS).subscribe();
    const empty = http.expectOne(request => request.url === '/api/resources');
    expect(empty.request.params.has('q')).toBe(false);
    empty.flush({ items: [], total: 0, page: 1, limit: 9, pages: 1 });
  });

  it('envoie un multipart avec progression et contrôle taille, extension et nom localement', () => {
    const file = new File(['%PDF-1.4'], 'fiche.PDF', { type: 'application/octet-stream' });
    expect(fileIssue(file)).toBe('');
    expect(fileIssue(new File([], 'vide.pdf'))).toContain('20 Mio');
    expect(fileIssue(new File(['x'], 'image.svg'))).toContain('compatible');
    expect(fileIssue(new File(['x'], '.local.pdf'))).toContain('interdit');
    const events: HttpEventType[] = [];
    api.upload(fields, file).subscribe(event => events.push(event.type));
    const req = http.expectOne('/api/resources');
    expect(req.request.method).toBe('POST');
    expect(req.request.reportUploadProgress || req.request.reportProgress).toBe(true);
    const data = req.request.body as FormData;
    expect(data.get('file')).toBe(file);
    expect(data.get('keywords')).toBe('Angular,Signals');
    expect(data.get('visibility')).toBe('private');
    req.event({ type: HttpEventType.UploadProgress, loaded: 3, total: 9 });
    req.flush({ id: 'resource' });
    expect(events).toContain(HttpEventType.UploadProgress);
  });

  it('cible les fichiers, les collections, l’activité et les actions sociales', () => {
    api.file('document', true).subscribe();
    const preview = http.expectOne('/api/resources/document/file?preview=1');
    expect(preview.request.responseType).toBe('blob');
    preview.flush(new Blob());
    api.collection('shared', 2).subscribe();
    http.expectOne('/api/resources/shared?page=2&limit=9').flush({});
    api.activity(3).subscribe();
    http.expectOne('/api/activity?page=3&limit=6').flush({});
    api.people(' Bob ', 1).subscribe();
    http.expectOne('/api/people?q=Bob&page=1').flush({});
    for (const action of ['accept', 'decline', 'cancel', 'remove'] as const) {
      api.relation('relation', action).subscribe();
      const request = http.expectOne('/api/friends/relation');
      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({ action });
      request.flush(null);
    }
    api.grant('document', 'ami').subscribe();
    const grant = http.expectOne('/api/resources/document/shares/ami');
    expect(grant.request.method).toBe('PUT');
    grant.flush(null);
    api.revoke('document', 'ami').subscribe();
    const revoke = http.expectOne('/api/resources/document/shares/ami');
    expect(revoke.request.method).toBe('DELETE');
    revoke.flush(null);
  });
});
