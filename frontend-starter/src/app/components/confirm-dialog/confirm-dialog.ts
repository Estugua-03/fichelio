import { Component, ElementRef, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'fl-confirm',
  template: `
    <dialog #dialog aria-labelledby="confirm-title" aria-describedby="confirm-body" class="confirm-dialog">
      <h2 id="confirm-title">{{ heading() }}</h2><p id="confirm-body">{{ body() }}</p>
      <form method="dialog" class="actions">
        <button class="button secondary" autofocus>Annuler</button>
        <button class="button danger" (click)="confirm.emit()">{{ action() }}</button>
      </form>
    </dialog>
  `,
})
export class ConfirmDialogComponent {
  readonly heading = input.required<string>();
  readonly body = input.required<string>();
  readonly action = input.required<string>();
  readonly confirm = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open() { this.dialog().nativeElement.showModal(); }
}
