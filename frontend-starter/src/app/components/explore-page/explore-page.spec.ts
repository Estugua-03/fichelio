import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { ExplorePageComponent } from './explore-page';

describe('Exploration publique', () => {
  it('reflète l’URL, affiche l’erreur, réessaie et présente un état vide', () => {
    const params = new BehaviorSubject(convertToParamMap({ q: 'signals', sort: 'ancien' }));
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: ActivatedRoute, useValue: { queryParamMap: params } },
    ] });
    const fixture = TestBed.createComponent(ExplorePageComponent);
    const http = TestBed.inject(HttpTestingController);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const find = () => http.expectOne(request => request.url === '/api/resources' && request.params.get('q') === 'signals');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Recherche en cours');
    expect(fixture.componentInstance.form.controls.sort.value).toBe('ancien');
    find().flush({ message: 'Panne fictive' }, { status: 503, statusText: 'Indisponible' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Impossible');
    fixture.componentInstance.load();
    find().flush({ items: [], total: 0, page: 1, pages: 1, limit: 9 });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aucun résultat');
    fixture.componentInstance.reset();
    expect(navigate).toHaveBeenCalledWith([], { relativeTo: expect.anything(), queryParams: { q: null, subject: null, kind: null, sort: null, page: null } });
    http.verify();
  });
});
