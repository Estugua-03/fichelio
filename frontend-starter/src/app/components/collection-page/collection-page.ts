import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { LibraryResource } from '../../shared/models/library.model';
import { Page } from '../../shared/models/page.model';
import { LibraryService } from '../../shared/services/library.service';
import { httpErrorMessage } from '../../shared/utils/http-error-message';
import { parsePage } from '../../shared/utils/library';
import { LoadState } from '../../shared/utils/load-state';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';
import { IconComponent } from '../icon/icon';
import { PagerComponent } from '../pager/pager';
import { ResourceCardComponent } from '../resource-card/resource-card';

@Component({
  imports: [RouterLink, IconComponent, PagerComponent, ResourceCardComponent, ConfirmDialogComponent],
  templateUrl: './collection-page.html',
})
export class CollectionPageComponent {
  private readonly library = inject(LibraryService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly notice = signal(this.router.currentNavigation()?.extras.state?.['notice'] as string | undefined);
  readonly error = signal('');
  readonly deleting = signal(false);
  readonly selected = signal<LibraryResource | null>(null);
  readonly view = this.route.snapshot.data['view'] as 'mine' | 'shared';
  readonly results = new LoadState<Page<LibraryResource>>(this.destroyRef);
  private page = 1;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: params => { this.page = parsePage(params.get('page')); this.load(); },
    });
  }

  load() { this.results.run(this.library.collection(this.view, this.page)); }

  remove() {
    const item = this.selected();
    if (!item || this.deleting()) return;
    this.deleting.set(true);
    this.error.set('');
    this.notice.set(undefined);
    this.library.delete(item.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.deleting.set(false))).subscribe({
      next: () => {
        this.notice.set('Ressource supprimée.');
        if (this.page > 1 && this.results.value()?.items.length === 1) this.go(this.page - 1);
        else this.load();
      },
      error: (error: unknown) => this.error.set(httpErrorMessage(error, 'Suppression impossible. Réessayez.')),
    });
  }
  go(page: number) { void this.router.navigate([], { relativeTo: this.route, queryParams: page > 1 ? { page } : {} }); }
}
