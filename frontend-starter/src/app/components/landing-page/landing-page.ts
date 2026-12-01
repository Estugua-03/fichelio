import { Component, DestroyRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEFAULT_FILTERS, LibraryResource } from '../../shared/models/library.model';
import { Page } from '../../shared/models/page.model';
import { LibraryService } from '../../shared/services/library.service';
import { LoadState } from '../../shared/utils/load-state';
import { IconComponent } from '../icon/icon';
import { ResourceCardComponent } from '../resource-card/resource-card';

@Component({
  imports: [RouterLink, IconComponent, ResourceCardComponent],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.css',
})
export class LandingPageComponent {
  private readonly library = inject(LibraryService);
  readonly recent = new LoadState<Page<LibraryResource>>(inject(DestroyRef));

  constructor() { this.load(); }

  load() {
    this.recent.run(this.library.explore(DEFAULT_FILTERS, 3), 'Impossible de charger les dernières publications.');
  }
}
