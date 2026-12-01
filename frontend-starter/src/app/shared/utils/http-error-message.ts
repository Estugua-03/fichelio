import { HttpErrorResponse } from '@angular/common/http';

export function httpErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return 'Serveur inaccessible. Réessayez dans un instant.';
  if (error.status >= 400 && error.status < 500 && typeof error.error?.message === 'string') return error.error.message;
  if (error.status === 404) return 'Ressource introuvable ou inaccessible.';
  if (error.status === 401) return 'Votre session a expiré. Reconnectez-vous.';
  return fallback;
}
