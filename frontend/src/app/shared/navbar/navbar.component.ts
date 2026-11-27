import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { TurnoService } from '../../core/turno.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="navbar">
      <div class="marca">
        <span class="logo">PF</span>
        <span class="nombre-app">ParkFlow AI</span>
      </div>

      <div class="estado-turno">
        @if (turno.estaAbierto()) {
          <span class="badge badge-abierto">● Turno ABIERTO</span>
          <button class="btn-cerrar" (click)="turno.mostrarModalCierre.set(true)">
            Cerrar Turno / Arqueo
          </button>
        } @else {
          <span class="badge badge-cerrado">⚠ Sin turno abierto</span>
        }
      </div>

      <nav class="enlaces">
        @if (auth.isAdmin()) {
          <a routerLink="/admin/turnos">Turnos</a>
          <a routerLink="/admin/usuarios">Usuarios</a>
        }
      </nav>

      <div class="usuario">
        <div class="datos">
          <strong>{{ auth.currentUser()?.nombre }}</strong>
          <small class="rol">{{ auth.currentUser()?.rol }}</small>
        </div>
        <button class="btn-logout" (click)="auth.logout()">Salir</button>
      </div>
    </header>
  `,
  styles: `
    .navbar {
      display: flex;
      align-items: center;
      gap: 18px;
      background: #0f172a;
      color: #fff;
      padding: 12px 22px;
      border-radius: 12px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }
    .marca { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 1.15rem; }
    .logo {
      background: #10b981;
      color: #064e3b;
      font-weight: 800;
      border-radius: 8px;
      padding: 4px 8px;
    }
    .estado-turno { display: flex; align-items: center; gap: 10px; flex: 1; }
    .badge { font-size: 0.82rem; font-weight: 700; padding: 5px 12px; border-radius: 99px; }
    .badge-abierto { background: #10b981; color: #064e3b; }
    .badge-cerrado { background: #f59e0b; color: #7c2d12; }
    .btn-cerrar {
      background: #dc2626;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 7px 12px;
      font-weight: 600;
      cursor: pointer;
      font-size: 0.85rem;
    }
    .btn-cerrar:hover { background: #b91c1c; }
    .enlaces { display: flex; gap: 14px; }
    .enlaces a {
      color: #93c5fd;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.92rem;
    }
    .enlaces a:hover { color: #fff; }
    .usuario { display: flex; align-items: center; gap: 12px; margin-left: auto; }
    .datos { text-align: right; line-height: 1.2; }
    .datos strong { display: block; font-size: 0.92rem; }
    .rol {
      font-size: 0.72rem;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .btn-logout {
      background: transparent;
      color: #fca5a5;
      border: 1px solid #7f1d1d;
      border-radius: 8px;
      padding: 6px 12px;
      cursor: pointer;
      font-weight: 600;
      font-size: 0.85rem;
    }
    .btn-logout:hover { background: #7f1d1d; color: #fff; }
  `
})
export class NavbarComponent {
  auth = inject(AuthService);
  turno = inject(TurnoService);
}