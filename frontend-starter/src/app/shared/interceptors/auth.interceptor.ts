import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const api = /^\/api\/(users|resources|people|friends|activity)(\/|\?|$)/.test(request.url);
  const token = api ? auth.token() : null;
  const outgoing = token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;

  return next(outgoing).pipe(catchError((error: unknown) => {
    // Une ancienne réponse 401 ne doit pas fermer une nouvelle session.
    if (token && token === auth.token() && error instanceof HttpErrorResponse && error.status === 401) {
      auth.logout();
      void router.navigateByUrl('/login?session=expired');
    }
    return throwError(() => error);
  }));
};
