import { Component, input, output } from '@angular/core';

@Component({
  selector: 'fl-pager',
  template: `
    @if (pages() > 1 || page() > 1) {
      <nav class="pagination" aria-label="Pagination">
        <button type="button" class="button secondary small" [disabled]="page() <= 1" (click)="change.emit(page() - 1)">Précédent</button>
        <span>Page {{ page() }} sur {{ pages() }}</span>
        <button type="button" class="button secondary small" [disabled]="page() >= pages()" (click)="change.emit(page() + 1)">Suivant</button>
      </nav>
    }
  `,
})
export class PagerComponent {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  readonly change = output<number>();
}
