import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Adjunta el token JWT (Authorization: Bearer) a todas las peticiones /api/**
 * y cierra la sesión (redirige a /login) cuando el backend responde 401.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();

  let request = req;
  if (token && req.url.startsWith('/api/')) {
    request = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(request).pipe(
    catchError((error) => {
      if (error?.status === 401) {
        auth.logout();
      }
      return throwError(() => error);
    })
  );
};