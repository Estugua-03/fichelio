import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LibraryResource } from '../../shared/models/library.model';
import { ResourcePageComponent } from './resource-page';

describe('Aperçu de fichier', () => {
  it('révoque l’URL Blob lors de la fermeture et de la sortie de la fiche', () => {
    const route = new BehaviorSubject(convertToParamMap({ id: 'a' }));
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: route } },
    ] });
    const make = vi.fn().mockReturnValueOnce('blob:document-1').mockReturnValueOnce('blob:document-2');
    const revoke = vi.fn();
    vi.stubGlobal('URL', class extends URL { static override createObjectURL = make; static override revokeObjectURL = revoke; });
    try {
      const fixture = TestBed.createComponent(ResourcePageComponent);
      const component = fixture.componentInstance;
      const http = TestBed.inject(HttpTestingController);
      const item: LibraryResource = {
        id: 'a', owner: { id: 'alice', name: 'Alice' }, own: false, title: 'Cours Angular',
        description: '', kind: 'Cours', subject: 'Développement web', keywords: [],
        visibility: 'public', originalName: 'cours.pdf', size: 15, mimeType: 'application/pdf', preview: true,
        createdAt: '2026-12-01T15:00:00Z', updatedAt: '2026-12-01T15:00:00Z',
      };
      http.expectOne('/api/resources/a').flush(item);
      const preview = () => {
        component.openPreview(item);
        http.expectOne('/api/resources/a/file?preview=1').flush(new Blob(['%PDF-1.3'], { type: 'application/pdf' }));
      };
      preview();
      expect(component.preview()?.url).toBe('blob:document-1');
      component.closePreview();
      expect(revoke).toHaveBeenCalledWith('blob:document-1');
      preview();
      fixture.destroy();
      expect(revoke).toHaveBeenCalledWith('blob:document-2');
      http.verify();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
