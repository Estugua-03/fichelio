export const SUBJECTS = [
  'Développement web', 'Bases de données', 'Algorithmique', 'Systèmes et réseaux',
  'Mathématiques', 'Gestion de projet', 'Anglais', 'Autre',
] as const;
export const KINDS = ['Cours', 'Fiche de révision', 'TD/TP', 'Corrigé', 'Annale', 'Autre'] as const;

export interface Person {
  id: string;
  name: string;
}

export interface ResourceFields {
  title: string;
  description: string;
  subject: string;
  kind: string;
  visibility: 'public' | 'private';
  keywords: string[];
}

export interface LibraryResource extends ResourceFields {
  id: string;
  owner: Person;
  own: boolean;
  originalName: string;
  mimeType: string;
  size: number;
  preview: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  sharedAt?: string;
}

export interface SearchFilters {
  q: string;
  subject: string;
  kind: string;
  sort: 'recent' | 'ancien';
  page: number;
}

export const DEFAULT_FILTERS: SearchFilters = { q: '', subject: '', kind: '', sort: 'recent', page: 1 };

export type RelationView = 'accepted' | 'received' | 'sent';
export type RelationAction = 'accept' | 'decline' | 'cancel' | 'remove';

export interface Friendship {
  id: string;
  person: Person;
  createdAt: string;
}

export interface SearchPerson extends Person {
  relationship: 'none' | RelationView;
}

export interface Share {
  person: Person;
  grantedAt: string;
}

export interface Activity {
  id: string;
  owner: Person;
  title: string;
  kind: 'publication' | 'share';
  at: string;
}
