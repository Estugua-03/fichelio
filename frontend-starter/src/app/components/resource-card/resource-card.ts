import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryResource } from '../../shared/models/library.model';
import { shortDate } from '../../shared/utils/library';
import { IconComponent } from '../icon/icon';

@Component({
  selector: 'fl-resource-card',
  imports: [RouterLink, IconComponent],
  templateUrl: './resource-card.html',
})
export class ResourceCardComponent {
  readonly resource = input.required<LibraryResource>();
  readonly manage = input(false);
  readonly remove = output<LibraryResource>();
  readonly date = computed(() => {
    const item = this.resource();
    return shortDate(item.sharedAt ?? item.publishedAt ?? item.createdAt);
  });
  readonly format = computed(() => this.resource().originalName.split('.').pop()?.toUpperCase());
}
