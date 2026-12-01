import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, Observable } from 'rxjs';
import { Friendship, RelationAction, RelationView, SearchPerson } from '../../shared/models/library.model';
import { Page } from '../../shared/models/page.model';
import { LibraryService } from '../../shared/services/library.service';
import { httpErrorMessage } from '../../shared/utils/http-error-message';
import { initials, shortDate } from '../../shared/utils/library';
import { LoadState } from '../../shared/utils/load-state';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';
import { IconComponent } from '../icon/icon';
import { PagerComponent } from '../pager/pager';

const views = [
  { path: null, key: 'accepted', label: 'Mes amis' },
  { path: 'recues', key: 'received', label: 'Reçues' },
  { path: 'envoyees', key: 'sent', label: 'Envoyées' },
  { path: 'recherche', key: 'search', label: 'Rechercher des étudiants' },
] as const;

@Component({
  imports: [RouterLink, ReactiveFormsModule, ConfirmDialogComponent, IconComponent, PagerComponent],
  templateUrl: './friends-page.html',
})
export class FriendsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly library = inject(LibraryService);
  private readonly destroyRef = inject(DestroyRef);
  readonly views = views;
  readonly view = signal<RelationView | 'search'>('accepted');
  readonly list = new LoadState<Page<Friendship>>(this.destroyRef);
  readonly searchResults = new LoadState<Page<SearchPerson>>(this.destroyRef);
  readonly searchInput = new FormControl('', { nonNullable: true });
  readonly query = signal('');
  readonly searchIssue = signal('');
  readonly busy = signal(false);
  readonly feedback = signal('');
  readonly error = signal('');
  readonly toRemove = signal<Friendship | null>(null);
  readonly initials = initials;
  readonly date = shortDate;
  private searchPage = 1;
  private listPage = 1;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: params => {
        const path = params.get('vue');
        const view = views.find(item => item.path === path)?.key ?? 'accepted';
        this.view.set(view);
        this.feedback.set('');
        this.error.set('');
        if (view === 'search' && this.query()) this.search(this.searchPage);
        if (view !== 'search') this.load();
      },
    });
  }

  load(page = 1) {
    const view = this.view();
    this.listPage = page;
    if (view !== 'search') this.list.run(this.library.relations(view, page));
  }

  submitSearch() {
    const name = this.searchInput.value.trim();
    if (name.length < 2 || name.length > 80) {
      this.searchIssue.set('Saisissez un nom public de 2 à 80 caractères.');
      return;
    }
    this.searchIssue.set('');
    this.query.set(name);
    this.search(1);
  }

  search(page: number) {
    this.searchPage = page;
    this.searchResults.run(this.library.people(this.query(), page));
  }

  invite(person: SearchPerson) {
    this.perform(this.library.invite(person.id), 'Invitation envoyée.');
  }

  update(relation: Friendship, action: RelationAction) {
    const messages = { accept: 'Invitation acceptée.', decline: 'Invitation refusée.', cancel: 'Invitation annulée.', remove: 'Ami retiré et accès révoqués.' };
    this.perform(this.library.relation(relation.id, action), messages[action]);
  }

  removeSelected() {
    const friend = this.toRemove();
    if (friend) this.update(friend, 'remove');
  }

  private perform(request: Observable<unknown>, message: string) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.feedback.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.feedback.set(message);
        if (this.view() === 'search') this.search(this.searchPage);
        else this.load(this.listPage);
      },
      error: (error: unknown) => this.error.set(httpErrorMessage(error, 'Impossible de mettre à jour cette relation.')),
    });
  }
}
