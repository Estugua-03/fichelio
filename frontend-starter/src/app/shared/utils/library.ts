import { ParamMap } from '@angular/router';
import { KINDS, SearchFilters, SUBJECTS } from '../models/library.model';

export const FILE_LIMIT = 20 * 1024 * 1024;
export const FILE_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.pptx';

export function fileIssue(file: File | null) {
  if (!file) return 'Choisissez un fichier.';
  const extension = file.name.toLowerCase().split('.').pop();
  if (!extension || !FILE_ACCEPT.split(',').includes('.' + extension)) return 'Choisissez un fichier PDF, image ou Office compatible.';
  if (file.size < 1 || file.size > FILE_LIMIT) return 'Le fichier doit contenir de 1 octet à 20 Mio.';
  if (file.name.trim().length > 180 || file.name.trim().startsWith('.') || /[\x00-\x1f\x7f/\\<>:"|?*\p{Cf}]/u.test(file.name)) {
    return 'Le nom du fichier contient un caractère interdit ou dépasse 180 caractères.';
  }
  return '';
}

export function parsePage(value: string | null) {
  return value && /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 10_000 ? Number(value) : 1;
}

export function readFilters(params: ParamMap): SearchFilters {
  const subject = SUBJECTS.find(value => value === params.get('subject')) ?? '';
  const kind = KINDS.find(value => value === params.get('kind')) ?? '';
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    subject, kind, sort: params.get('sort') === 'ancien' ? 'ancien' : 'recent',
    page: parsePage(params.get('page')),
  };
}

export function filterParams(filters: SearchFilters) {
  return {
    q: filters.q.trim() || null, subject: filters.subject || null, kind: filters.kind || null,
    sort: filters.sort === 'recent' ? null : filters.sort, page: filters.page > 1 ? filters.page : null,
  };
}

export function initials(name: string | undefined) {
  return name?.trim().split(/\s+/).slice(0, 2).map(word => [...word][0]).join('').toLocaleUpperCase('fr') || 'F';
}

export function displaySize(size: number) {
  if (size < 1024) return `${size} o`;
  const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  if (size < 1024 * 1024) return `${format.format(size / 1024)} Kio`;
  return `${format.format(size / (1024 * 1024))} Mio`;
}

export function shortDate(value: string) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}
