import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ResourceFormComponent } from './resource-form';

describe('Dépôt de ressource', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('valide, indique la progression, conserve la saisie après erreur et peut réessayer', () => {
    const fixture = TestBed.createComponent(ResourceFormComponent);
    const form = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    form.submit();
    http.expectNone('/api/resources');
    expect(form.fileError()).toBe('Choisissez un fichier.');

    form.form.setValue({ title: 'Angular', description: 'Saisie à conserver', subject: 'Développement web', kind: 'Cours', visibility: 'private', keywords: 'Angular' });
    const file = new File(['%PDF-1.4'], 'fiche.pdf');
    form.choose(file);
    form.submit();
    form.submit();
    const upload = http.expectOne('/api/resources');
    upload.event({ type: HttpEventType.UploadProgress, loaded: 15, total: 30 });
    fixture.detectChanges();
    expect(form.progress()).toBe(50);
    expect(fixture.nativeElement.querySelector('progress').value).toBe(50);
    upload.flush({ message: 'Dépôt refusé.' }, { status: 415, statusText: 'Unsupported Media Type' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Dépôt refusé.');
    expect(form.saving()).toBe(false);
    expect(form.file()).toBe(file);
    expect(form.form.controls.description.value).toBe('Saisie à conserver');

    form.submit();
    http.expectOne('/api/resources').flush({ id: 'new-document' }, { status: 201, statusText: 'Created' });
    expect(navigate).toHaveBeenCalledWith(['/ressources', 'new-document'], { state: { notice: 'Ressource déposée.' } });
  });
});
