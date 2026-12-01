import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Activity, DEFAULT_FILTERS, Friendship, LibraryResource } from '../../shared/models/library.model';
import { Page } from '../../shared/models/page.model';
import { AuthService } from '../../shared/services/auth.service';
import { LibraryService } from '../../shared/services/library.service';
import { shortDate } from '../../shared/utils/library';
import { LoadState } from '../../shared/utils/load-state';
import { IconComponent } from '../icon/icon';
import { PagerComponent } from '../pager/pager';
import { ResourceCardComponent } from '../resource-card/resource-card';

@Component({
  imports: [RouterLink, IconComponent, PagerComponent, ResourceCardComponent],
  templateUrl: './dashboard-page.html',
})
export class DashboardPageComponent {
  private readonly library = inject(LibraryService);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly recent = new LoadState<Page<LibraryResource>>(this.destroyRef);
  readonly activity = new LoadState<Page<Activity>>(this.destroyRef);
  readonly incoming = new LoadState<Page<Friendship>>(this.destroyRef);
  readonly activityPage = signal(1);
  readonly date = shortDate;

  constructor() {
    this.loadRecent();
    this.loadActivity();
    this.loadInvites();
  }
  loadRecent() { this.recent.run(this.library.explore(DEFAULT_FILTERS, 3)); }
  loadInvites() { this.incoming.run(this.library.relations('received', 1, 4)); }
  loadActivity(page = this.activityPage()) {
    this.activityPage.set(page);
    this.activity.run(this.library.activity(page));
  }
}
