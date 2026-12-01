import { DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';
import { httpErrorMessage } from './http-error-message';

export class LoadState<T> {
  readonly value = signal<T | null>(null);
  readonly error = signal('');
  readonly pending = signal(true);
  private request?: Subscription;

  constructor(private readonly destroyRef: DestroyRef) {}

  run(source: Observable<T>, fallback = 'Impossible de charger cette page.') {
    this.request?.unsubscribe();
    this.pending.set(true);
    this.error.set('');
    this.value.set(null);
    this.request = source.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: result => {
        this.value.set(result);
        this.pending.set(false);
      },
      error: (error: unknown) => {
        this.error.set(httpErrorMessage(error, fallback));
        this.pending.set(false);
      },
    });
  }
}
