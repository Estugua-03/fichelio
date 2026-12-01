import { HttpEventType } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { KINDS, LibraryResource, ResourceFields, SUBJECTS } from '../../shared/models/library.model';
import { LibraryService } from '../../shared/services/library.service';
import { httpErrorMessage } from '../../shared/utils/http-error-message';
import { displaySize, FILE_ACCEPT, fileIssue } from '../../shared/utils/library';
import { IconComponent } from '../icon/icon';

@Component({
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  templateUrl: './resource-form.html',
})
export class ResourceFormComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(LibraryService);
  private readonly destroyRef = inject(DestroyRef);
  readonly id = this.route.snapshot.paramMap.get('id');
  readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', Validators.maxLength(1200)],
    subject: ['', Validators.required],
    kind: ['', Validators.required],
    visibility: ['private' as ResourceFields['visibility'], Validators.required],
    keywords: '',
  });
  readonly subjects = SUBJECTS;
  readonly kinds = KINDS;
  readonly accept = FILE_ACCEPT;
  readonly file = signal<File | null>(null);
  readonly fileError = signal('');
  readonly error = signal('');
  readonly loadError = signal('');
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly progress = signal<number | null>(null);
  readonly previous = signal<LibraryResource | null>(null);
  readonly size = displaySize;

  constructor() { if (this.id) this.load(this.id); }

  load(id: string) {
    this.loadError.set('');
    this.loading.set(true);
    this.service.resource(id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false))).subscribe({
      next: item => {
        if (!item.own) { void this.router.navigateByUrl('/acces-refuse'); return; }
        this.previous.set(item);
        this.form.setValue({
          title: item.title, description: item.description, subject: item.subject,
          kind: item.kind, visibility: item.visibility, keywords: item.keywords.join(', '),
        });
      },
      error: (error: unknown) => this.loadError.set(httpErrorMessage(error, 'Impossible de charger la ressource.')),
    });
  }

  choose(file: File | null) {
    this.file.set(file);
    this.fileError.set(fileIssue(file));
  }

  submit() {
    if (this.saving() || this.loading()) return;
    this.form.markAllAsTouched();
    this.error.set('');
    const raw = this.form.getRawValue();
    const keywords = [...new Set(raw.keywords.split(',').map(word => word.trim()).filter(Boolean))];
    const title = raw.title.trim();
    const file = this.file();
    const problem = this.id ? '' : fileIssue(file);
    this.fileError.set(problem);
    if (this.form.invalid || title.length < 2 || keywords.length > 10 || keywords.some(word => word.length > 32) || problem) {
      this.error.set('Vérifiez le titre, la matière, le type et les mots-clés. Le titre doit comporter au moins deux caractères.');
      return;
    }
    const fields = { ...raw, title, description: raw.description.trim(), keywords };
    this.saving.set(true);
    this.progress.set(null);
    const response = {
      error: (error: unknown) => this.error.set(httpErrorMessage(error, 'Enregistrement impossible. Vos informations sont conservées.')),
    };
    if (this.id) {
      this.service.update(this.id, fields).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
        ...response,
        next: item => this.saved(item, 'Modifications enregistrées.'),
      });
    } else if (file) {
      this.progress.set(0);
      this.service.upload(fields, file).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
        ...response,
        next: event => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.progress.set(Math.min(100, Math.round(100 * event.loaded / event.total)));
          }
          if (event.type === HttpEventType.Response && event.body) this.saved(event.body, 'Ressource déposée.');
        },
      });
    }
  }

  private saved(item: LibraryResource, notice: string) {
    void this.router.navigate(['/ressources', item.id], { state: { notice } });
  }
}
