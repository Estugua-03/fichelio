import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DEFAULT_FILTERS, KINDS, LibraryResource, SearchFilters, SUBJECTS } from '../../shared/models/library.model';
import { Page } from '../../shared/models/page.model';
import { LibraryService } from '../../shared/services/library.service';
import { filterParams, readFilters } from '../../shared/utils/library';
import { LoadState } from '../../shared/utils/load-state';
import { IconComponent } from '../icon/icon';
import { PagerComponent } from '../pager/pager';
import { ResourceCardComponent } from '../resource-card/resource-card';

@Component({
  imports: [ReactiveFormsModule, IconComponent, PagerComponent, ResourceCardComponent],
  templateUrl: './explore-page.html',
})
export class ExplorePageComponent {
  private readonly library = inject(LibraryService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly form = inject(FormBuilder).nonNullable.group({
    q: '', subject: '', kind: '', sort: this.initialSort(),
  });
  readonly filters = signal(DEFAULT_FILTERS);
  readonly results = new LoadState<Page<LibraryResource>>(this.destroyRef);
  readonly subjects = SUBJECTS;
  readonly kinds = KINDS;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: params => {
        const { page, ...fields } = readFilters(params);
        this.filters.set({ ...fields, page });
        this.form.setValue(fields);
        this.load();
      },
    });
  }

  search() { this.navigate({ ...this.form.getRawValue(), page: 1 }); }
  reset() { this.navigate(DEFAULT_FILTERS); }
  go(page: number) { this.navigate({ ...this.filters(), page }); }
  load() { this.results.run(this.library.explore(this.filters())); }

  private navigate(filters: SearchFilters) {
    const params = filterParams(filters);
    if (JSON.stringify(params) === JSON.stringify(filterParams(this.filters()))) {
      const { page: _page, ...fields } = filters;
      this.form.setValue(fields);
    }
    void this.router.navigate([], { relativeTo: this.route, queryParams: params });
  }

  private initialSort(): SearchFilters['sort'] { return 'recent'; }
}
