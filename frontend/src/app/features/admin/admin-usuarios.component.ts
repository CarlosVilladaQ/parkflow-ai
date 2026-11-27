import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface UsuarioResponse {
  id: number;
  username: string;
  nombreCompleto: string;
  rol: string;
  activo: boolean;
}

@Component({
  selector: 'app-admin-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-container">
      <h2>Gestión de Usuarios</h2>

      <form class="form-crear" (ngSubmit)="crearUsuario()">
        <input type="text" [(ngModel)]="nuevoUsername" name="username" placeholder="Usuario" required />
        <input type="text" [(ngModel)]="nuevoNombre" name="nombre" placeholder="Nombre completo" required />
        <input type="password" [(ngModel)]="nuevoPassword" name="password" placeholder="Contraseña inicial" required />
        <select [(ngModel)]="nuevoRol" name="rol">
          <option value="OPERARIO">OPERARIO</option>
          <option value="ADMIN">ADMIN</option>
        </select>
        <button type="submit">Crear Usuario</button>
      </form>

      @if (error()) {
        <p class="error">{{ error() }}</p>
      }

      <div class="tabla-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Usuario</th>
              <th>Nombre</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (u of usuarios(); track u.id) {
              <tr>
                <td>{{ u.id }}</td>
                <td>{{ u.username }}</td>
                <td>{{ u.nombreCompleto }}</td>
                <td>{{ u.rol }}</td>
                <td>
                  <span [class]="u.activo ? 'badge-activo' : 'badge-inactivo'">
                    {{ u.activo ? 'ACTIVO' : 'INACTIVO' }}
                  </span>
                </td>
                <td class="acciones">
                  <button type="button" (click)="toggleEstado(u)">
                    {{ u.activo ? 'Desactivar' : 'Activar' }}
                  </button>
                  <button type="button" (click)="resetearClave(u)">Resetear Clave</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .admin-container { max-width: 1000px; margin: 1.5rem auto; padding: 0 1rem; color: #f8fafc; }
    .form-crear { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 1.25rem; }
    .form-crear input, .form-crear select { padding: 0.55rem 0.75rem; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #f8fafc; }
    .form-crear button, .acciones button { padding: 0.55rem 0.9rem; border: none; border-radius: 6px; background: #0284c7; color: #fff; cursor: pointer; font-weight: 600; }
    .tabla-wrapper { overflow-x: auto; background: #1e293b; border-radius: 10px; border: 1px solid #334155; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #334155; }
    th { background: #0f172a; color: #94a3b8; }
    .acciones { display: flex; gap: 0.5rem; }
    .badge-activo { background: #166534; color: #bbf7d0; padding: 0.2rem 0.55rem; border-radius: 999px; font-size: 0.75rem; }
    .badge-inactivo { background: #7f1d1d; color: #fecaca; padding: 0.2rem 0.55rem; border-radius: 999px; font-size: 0.75rem; }
    .error { color: #fca5a5; margin-bottom: 1rem; }
  `]
})
export class AdminUsuariosComponent implements OnInit {
  private http = inject(HttpClient);

  usuarios = signal<UsuarioResponse[]>([]);
  error = signal('');

  nuevoUsername = '';
  nuevoNombre = '';
  nuevoPassword = '';
  nuevoRol = 'OPERARIO';

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  cargarUsuarios(): void {
    this.http.get<UsuarioResponse[]>('/api/admin/usuarios').subscribe({
      next: (lista) => this.usuarios.set(lista),
      error: () => this.error.set('Error al cargar usuarios.')
    });
  }

  crearUsuario(): void {
    if (!this.nuevoUsername.trim() || !this.nuevoNombre.trim() || !this.nuevoPassword.trim()) {
      this.error.set('Completa todos los campos para crear el usuario.');
      return;
    }
    this.error.set('');
    this.http.post('/api/admin/usuarios', {
      username: this.nuevoUsername.trim(),
      nombreCompleto: this.nuevoNombre.trim(),
      password: this.nuevoPassword,
      rol: this.nuevoRol
    }).subscribe({
      next: () => {
        this.nuevoUsername = '';
        this.nuevoNombre = '';
        this.nuevoPassword = '';
        this.cargarUsuarios();
      },
      error: (err: unknown) => {
        const msg = (err as { error?: { message?: string } })?.error?.message;
        this.error.set(msg || 'No se pudo crear el usuario.');
      }
    });
  }

  toggleEstado(u: UsuarioResponse): void {
    this.http.patch(`/api/admin/usuarios/${u.id}/estado`, { activo: !u.activo }).subscribe({
      next: () => this.cargarUsuarios(),
      error: () => this.error.set('No se pudo actualizar el estado del usuario.')
    });
  }

  resetearClave(u: UsuarioResponse): void {
    const nuevaPassword = window.prompt(`Nueva contraseña para ${u.username} (mínimo 6 caracteres):`);
    if (!nuevaPassword || nuevaPassword.trim().length < 6) {
      return;
    }
    this.http.patch(`/api/admin/usuarios/${u.id}/password`, { nuevaPassword: nuevaPassword.trim() }).subscribe({
      next: () => alert('Contraseña actualizada correctamente.'),
      error: () => this.error.set('No se pudo actualizar la contraseña.')
    });
  }
}