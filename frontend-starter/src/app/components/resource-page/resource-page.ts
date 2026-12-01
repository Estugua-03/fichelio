import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { LibraryResource } from '../../shared/models/library.model';
import { LibraryService } from '../../shared/services/library.service';
import { httpErrorMessage } from '../../shared/utils/http-error-message';
import { displaySize, shortDate } from '../../shared/utils/library';
import { LoadState } from '../../shared/utils/load-state';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';
import { IconComponent } from '../icon/icon';
import { SharingComponent } from '../sharing/sharing';

@Component({
  imports: [RouterLink, IconComponent, ConfirmDialogComponent, SharingComponent],
  templateUrl: './resource-page.html',
})
export class ResourcePageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly library = inject(LibraryService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  readonly details = new LoadState<LibraryResource>(this.destroyRef);
  readonly preview = signal<{ url: string; safeUrl: SafeResourceUrl } | null>(null);
  readonly previewError = signal('');
  readonly actionError = signal('');
  readonly notice = signal(this.router.currentNavigation()?.extras.state?.['notice'] as string | undefined);
  readonly previewing = signal(false);
  readonly downloading = signal(false);
  readonly deleting = signal(false);
  readonly shortDate = shortDate;
  readonly size = displaySize;
  private id = '';
  private previewRequest?: Subscription;
  private readonly downloads = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: params => { this.id = params.get('id') ?? ''; this.load(); },
    });
    this.destroyRef.onDestroy(() => {
      this.closePreview();
      for (const [url, timer] of this.downloads) {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
      }
    });
  }

  load() {
    this.closePreview();
    this.previewError.set('');
    this.actionError.set('');
    this.details.run(this.library.resource(this.id));
  }

  openPreview(item: LibraryResource) {
    this.closePreview();
    this.previewError.set('');
    this.previewing.set(true);
    this.previewRequest = this.library.file(item.id, true).pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.previewing.set(false)),
    ).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        // L'URL est locale, créée après le contrôle API du type et des droits.
        this.preview.set({ url, safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl(url) });
      },
      error: (error: unknown) => this.previewError.set(httpErrorMessage(error, 'Impossible de charger l’aperçu.')),
    });
  }

  closePreview() {
    this.previewRequest?.unsubscribe();
    const current = this.preview();
    if (current) URL.revokeObjectURL(current.url);
    this.preview.set(null);
  }

  download(item: LibraryResource) {
    this.actionError.set('');
    this.downloading.set(true);
    this.library.file(item.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.downloading.set(false))).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = item.originalName;
        link.click();
        this.downloads.set(url, setTimeout(() => {
          URL.revokeObjectURL(url);
          this.downloads.delete(url);
        }, 10_000));
      },
      error: (error: unknown) => this.actionError.set(httpErrorMessage(error, 'Impossible de télécharger le fichier.')),
    });
  }

  delete(item: LibraryResource) {
    this.actionError.set('');
    this.deleting.set(true);
    this.library.delete(item.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.deleting.set(false))).subscribe({
      next: () => { void this.router.navigate(['/mes-ressources'], { state: { notice: 'Ressource supprimée.' } }); },
      error: (error: unknown) => this.actionError.set(httpErrorMessage(error, 'Suppression impossible. Réessayez.')),
    });
  }

  fileType(item: LibraryResource) { return item.originalName.split('.').pop()?.toUpperCase(); }

  previewFailed() {
    this.closePreview();
    this.previewError.set('Ce navigateur n’a pas pu afficher le fichier.');
  }
}
