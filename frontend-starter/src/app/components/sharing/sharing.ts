import { Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';
import { Friendship, Share } from '../../shared/models/library.model';
import { Page } from '../../shared/models/page.model';
import { LibraryService } from '../../shared/services/library.service';
import { httpErrorMessage } from '../../shared/utils/http-error-message';
import { initials, shortDate } from '../../shared/utils/library';
import { LoadState } from '../../shared/utils/load-state';
import { IconComponent } from '../icon/icon';
import { PagerComponent } from '../pager/pager';

@Component({
  selector: 'fl-sharing',
  imports: [RouterLink, IconComponent, PagerComponent],
  templateUrl: './sharing.html',
})
export class SharingComponent implements OnInit {
  readonly resourceId = input.required<string>();
  private readonly library = inject(LibraryService);
  private readonly destroyRef = inject(DestroyRef);
  readonly shares = new LoadState<Share[]>(this.destroyRef);
  readonly friends = new LoadState<Page<Friendship>>(this.destroyRef);
  readonly selected = signal(new Set<string>());
  readonly saving = signal(false);
  readonly notice = signal('');
  readonly error = signal('');
  readonly initials = initials;
  readonly date = shortDate;
  private page = 1;

  ngOnInit() { this.reload(); }
  reload() {
    this.shares.run(this.library.shares(this.resourceId()));
    this.loadFriends(this.page);
  }

  loadFriends(page: number) {
    this.page = page;
    this.friends.run(this.library.relations('accepted', page));
  }

  hasShare(id: string) { return this.shares.value()?.some(share => share.person.id === id); }

  select(id: string, checked: boolean) {
    const selection = new Set(this.selected());
    if (checked) selection.add(id);
    else selection.delete(id);
    this.selected.set(selection);
  }

  grant() {
    if (!this.selected().size || this.saving()) return;
    this.startAction();
    const targets = [...this.selected()];
    const requests = targets.map(user => this.library.grant(this.resourceId(), user).pipe(
      map(() => ({ user, issue: '' })),
      catchError((error: unknown) => of({ user, issue: httpErrorMessage(error, 'Le partage a échoué.') })),
    ));
    forkJoin(requests).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
      next: results => {
        this.selected.set(new Set(results.filter(result => result.issue).map(result => result.user)));
        const count = results.length - this.selected().size;
        if (count) this.notice.set(count === 1 ? 'Accès accordé.' : `${count} accès accordés.`);
        this.error.set([...new Set(results.map(result => result.issue).filter(Boolean))].join(' '));
        this.reload();
      },
    });
  }

  revoke(id: string) {
    if (this.saving()) return;
    this.startAction();
    this.library.revoke(this.resourceId(), id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
      next: () => { this.notice.set('Accès retiré.'); this.reload(); },
      error: (error: unknown) => this.error.set(httpErrorMessage(error, 'Impossible de retirer l’accès.')),
    });
  }

  private startAction() {
    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
  }
}
