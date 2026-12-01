import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { FriendsPageComponent } from './friends-page';

describe('Recherche d’étudiants et invitations', () => {
  it('refuse un terme trop court puis actualise l’état après envoi et annulation', () => {
    const route = new BehaviorSubject(convertToParamMap({ vue: 'recherche' }));
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: ActivatedRoute, useValue: { queryParamMap: route } },
    ] });
    const fixture = TestBed.createComponent(FriendsPageComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    component.searchInput.setValue('b');
    component.submitSearch();
    expect(component.searchIssue()).toContain('2 à 80');
    http.expectNone(request => request.url === '/api/people');

    component.searchInput.setValue('Bob');
    component.submitSearch();
    expect(component.searchResults.pending()).toBe(true);
    const bob = { id: 'bob', name: 'Bob', relationship: 'none' as const };
    const people = { page: 1, pages: 1, limit: 9, total: 1, items: [bob] };
    http.expectOne('/api/people?q=Bob&page=1').flush(people);
    component.invite(bob);
    const invite = http.expectOne('/api/friends');
    expect(invite.request.body).toEqual({ userId: 'bob' });
    invite.flush({ id: 'relation' });
    expect(component.feedback()).toBe('Invitation envoyée.');
    http.expectOne('/api/people?q=Bob&page=1').flush({ ...people, items: [{ ...bob, relationship: 'sent' }] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Invitation envoyée');

    route.next(convertToParamMap({ vue: 'envoyees' }));
    const relation = { id: 'relation', person: bob, createdAt: '2026-12-01T10:00:00Z' };
    http.expectOne('/api/friends?view=sent&page=1&limit=9').flush({ ...people, items: [relation] });
    component.update(relation, 'cancel');
    const cancel = http.expectOne('/api/friends/relation');
    expect(cancel.request.body).toEqual({ action: 'cancel' });
    cancel.flush(null);
    http.expectOne('/api/friends?view=sent&page=1&limit=9').flush({ ...people, items: [], total: 0 });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Invitation annulée.');
    expect(fixture.nativeElement.textContent).toContain('Aucune invitation');
    http.verify();
  });
});
