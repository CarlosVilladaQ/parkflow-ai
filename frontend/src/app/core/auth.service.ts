import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

export interface UsuarioSesion {
  id: number;
  username: string;
  nombre: string;
  rol: string;
}

export interface AuthResponse {
  token: string;
  tipoToken: string;
  usuarioId: number;
  username: string;
  nombreCompleto: string;
  rol: string;
}

const TOKEN_KEY = 'parkflow_token';
const USER_KEY = 'parkflow_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  /** Datos del usuario de la sesión actual (null si no hay sesión). */
  currentUser = signal<UsuarioSesion | null>(this.leerUsuario());

  /** True si hay usuario cargado y token persistido. */
  isAuthenticated = computed(() => this.currentUser() !== null && !!this.leerToken());

  /** True si el rol del usuario es ADMIN. */
  isAdmin = computed(() => this.currentUser()?.rol === 'ADMIN');

  login(username: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { username, password }).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_KEY, res.token);
        const usuario: UsuarioSesion = {
          id: res.usuarioId,
          username: res.username,
          nombre: res.nombreCompleto,
          rol: res.rol
        };
        localStorage.setItem(USER_KEY, JSON.stringify(usuario));
        this.currentUser.set(usuario);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.leerToken();
  }

  private leerToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private leerUsuario(): UsuarioSesion | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as UsuarioSesion;
    } catch {
      return null;
    }
  }
}