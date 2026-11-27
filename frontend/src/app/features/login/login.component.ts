import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-wrapper">
      <div class="login-card">
        <h1>ParkFlow AI</h1>
        <p class="subtitle">Control de Operación y Caja</p>

        <form (ngSubmit)="onSubmit()">
          <div class="field">
            <label for="username">Usuario</label>
            <input
              id="username"
              name="username"
              type="text"
              [(ngModel)]="username"
              required
              autocomplete="username"
              placeholder="Ej. admin o operario1"
            />
          </div>

          <div class="field">
            <label for="password">Contraseña</label>
            <input
              id="password"
              name="password"
              type="password"
              [(ngModel)]="password"
              required
              autocomplete="current-password"
              placeholder="••••••••"
            />
          </div>

          @if (error()) {
            <div class="error-box">{{ error() }}</div>
          }

          <button type="submit" [disabled]="cargando()">
            {{ cargando() ? 'Ingresando...' : 'Iniciar Sesión' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0f172a;
      padding: 1rem;
    }
    .login-card {
      width: 100%;
      max-width: 380px;
      background: #1e293b;
      color: #f8fafc;
      padding: 2rem;
      border-radius: 12px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
    }
    h1 {
      margin: 0;
      font-size: 1.6rem;
      color: #38bdf8;
    }
    .subtitle {
      margin: 0.25rem 0 1.5rem;
      color: #94a3b8;
      font-size: 0.9rem;
    }
    .field {
      margin-bottom: 1rem;
    }
    label {
      display: block;
      margin-bottom: 0.35rem;
      font-size: 0.85rem;
      color: #cbd5e1;
    }
    input {
      width: 100%;
      padding: 0.65rem 0.75rem;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #0f172a;
      color: #f8fafc;
      font-size: 0.95rem;
      box-sizing: border-box;
    }
    input:focus {
      outline: none;
      border-color: #38bdf8;
    }
    .error-box {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid #ef4444;
      color: #fca5a5;
      padding: 0.65rem;
      border-radius: 8px;
      font-size: 0.85rem;
      margin-bottom: 1rem;
    }
    button {
      width: 100%;
      padding: 0.75rem;
      border: none;
      border-radius: 8px;
      background: #0284c7;
      color: #fff;
      font-weight: 600;
      font-size: 0.95rem;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  `]
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  username = '';
  password = '';
  cargando = signal(false);
  error = signal('');

  constructor() {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/operacion']);
    }
  }

  onSubmit(): void {
    if (!this.username.trim() || !this.password.trim()) {
      this.error.set('Ingresa usuario y contraseña.');
      return;
    }
    this.cargando.set(true);
    this.error.set('');

    this.auth.login(this.username.trim(), this.password).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/operacion']);
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        const mensaje = (err as { error?: { message?: string } })?.error?.message;
        this.error.set(mensaje || 'Credenciales inválidas o usuario inactivo.');
      }
    });
  }
}