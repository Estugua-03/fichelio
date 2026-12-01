import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SharingComponent } from './sharing';

describe('Partage privé', () => {
  it('accorde des accès indépendants, conserve les échecs et recharge après révocation', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const fixture = TestBed.createComponent(SharingComponent);
    const component = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const date = '2026-12-01T10:00:00Z';
    const bob = { id: 'bob', name: 'Bob' };
    const zoe = { id: 'zoe', name: 'Zoé' };
    const friends = {
      items: [{ id: 'r1', person: bob, createdAt: date }, { id: 'r2', person: zoe, createdAt: date }],
      page: 1, pages: 1, limit: 9, total: 2,
    };
    const refresh = (hasBob: boolean) => {
      http.expectOne('/api/resources/document/shares').flush(hasBob ? [{ person: bob, grantedAt: date }] : []);
      http.expectOne('/api/friends?view=accepted&page=1&limit=9').flush(friends);
    };
    fixture.componentRef.setInput('resourceId', 'document');
    fixture.detectChanges();
    refresh(false);
    component.select('bob', true);
    component.select('zoe', true);
    component.grant();
    http.expectOne('/api/resources/document/shares/bob').flush(null);
    http.expectOne('/api/resources/document/shares/zoe').flush({ message: 'Amitié terminée.' }, { status: 409, statusText: 'Conflict' });
    expect(component.selected()).toEqual(new Set(['zoe']));
    expect(component.error()).toBe('Amitié terminée.');
    expect(component.notice()).toBe('Accès accordé.');
    refresh(true);
    expect(component.hasShare('bob')).toBe(true);

    component.revoke('bob');
    http.expectOne({ method: 'DELETE', url: '/api/resources/document/shares/bob' }).flush(null);
    refresh(false);
    expect(component.hasShare('bob')).toBe(false);
    expect(component.notice()).toBe('Accès retiré.');
    http.verify();
  });
});
