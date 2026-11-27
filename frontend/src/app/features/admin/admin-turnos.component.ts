import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface TurnoAdminItem {
  id: number;
  usuarioId: number;
  nombreUsuario: string;
  username: string;
  fechaApertura: string;
  fechaCierre: string | null;
  baseInicial: number;
  totalRecaudadoSistema: number;
  totalEsperado: number;
  efectivoDeclarado: number | null;
  diferencia: number | null;
  estado: string;
  observaciones: string | null;
}

interface ResumenTurnosAdminResponse {
  turnos: TurnoAdminItem[];
  totalBaseInicial: number;
  totalRecaudadoSistema: number;
  totalEfectivoDeclarado: number;
  totalDiferencia: number;
}

@Component({
  selector: 'app-admin-turnos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-container">
      <h2>Auditoría de Turnos de Caja</h2>

      <div class="filtros">
        <input
          type="date"
          [(ngModel)]="filtroFecha"
          (change)="cargarTurnos()"
        />
        <button (click)="limpiarFiltros()">Limpiar filtro</button>
      </div>

      @if (resumen(); as res) {
        <div class="chips-resumen">
          <div class="chip">Base inicial total: {{ res.totalBaseInicial | currency:'COP':'symbol-narrow':'1.0-0' }}</div>
          <div class="chip">Recaudado sistema: {{ res.totalRecaudadoSistema | currency:'COP':'symbol-narrow':'1.0-0' }}</div>
          <div class="chip">Efectivo declarado: {{ res.totalEfectivoDeclarado | currency:'COP':'symbol-narrow':'1.0-0' }}</div>
          <div class="chip">Diferencia total: {{ res.totalDiferencia | currency:'COP':'symbol-narrow':'1.0-0' }}</div>
        </div>

        <div class="tabla-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Operario</th>
                <th>Estado</th>
                <th>Apertura</th>
                <th>Cierre</th>
                <th>Base</th>
                <th>Esperado</th>
                <th>Declarado</th>
                <th>Diferencia</th>
              </tr>
            </thead>
            <tbody>
              @for (t of res.turnos; track t.id) {
                <tr>
                  <td>#{{ t.id }}</td>
                  <td>{{ t.nombreUsuario || t.username }}</td>
                  <td>
                    <span [class]="t.estado === 'ABIERTO' ? 'badge-abierto' : 'badge-cerrado'">
                      {{ t.estado }}
                    </span>
                  </td>
                  <td>{{ t.fechaApertura | date:'short' }}</td>
                  <td>{{ t.fechaCierre ? (t.fechaCierre | date:'short') : 'En curso' }}</td>
                  <td>{{ t.baseInicial | currency:'COP':'symbol-narrow':'1.0-0' }}</td>
                  <td>{{ t.totalEsperado | currency:'COP':'symbol-narrow':'1.0-0' }}</td>
                  <td>{{ t.efectivoDeclarado !== null ? (t.efectivoDeclarado | currency:'COP':'symbol-narrow':'1.0-0') : '-' }}</td>
                  <td>{{ t.diferencia !== null ? (t.diferencia | currency:'COP':'symbol-narrow':'1.0-0') : '-' }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="9" style="text-align:center;">No hay turnos registrados para este filtro.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (error()) {
        <p class="error">{{ error() }}</p>
      }
    </div>
  `,
  styles: [`
    .admin-container { max-width: 1150px; margin: 1.5rem auto; padding: 0 1rem; color: #f8fafc; }
    .filtros { display: flex; gap: 0.75rem; margin-bottom: 1rem; }
    .filtros input, .filtros button { padding: 0.5rem 0.75rem; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #f8fafc; }
    .chips-resumen { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem; }
    .chip { background: #1e293b; border: 1px solid #334155; padding: 0.6rem 1rem; border-radius: 8px; font-weight: 600; font-size: 0.9rem; }
    .tabla-wrapper { overflow-x: auto; background: #1e293b; border-radius: 10px; border: 1px solid #334155; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
    th, td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #334155; }
    th { background: #0f172a; color: #94a3b8; }
    .badge-abierto { background: #166534; color: #bbf7d0; padding: 0.2rem 0.5rem; border-radius: 999px; font-size: 0.75rem; }
    .badge-cerrado { background: #334155; color: #cbd5e1; padding: 0.2rem 0.5rem; border-radius: 999px; font-size: 0.75rem; }
    .error { color: #fca5a5; margin-top: 1rem; }
  `]
})
export class AdminTurnosComponent implements OnInit {
  private http = inject(HttpClient);

  resumen = signal<ResumenTurnosAdminResponse | null>(null);
  error = signal('');
  filtroFecha = '';

  ngOnInit(): void {
    this.cargarTurnos();
  }

  cargarTurnos(): void {
    this.error.set('');
    const params: Record<string, string> = {};
    if (this.filtroFecha) {
      params['fecha'] = this.filtroFecha;
    }
    this.http.get<ResumenTurnosAdminResponse>('/api/admin/turnos', { params }).subscribe({
      next: (data) => this.resumen.set(data),
      error: () => this.error.set('No se pudieron cargar los turnos de caja.')
    });
  }

  limpiarFiltros(): void {
    this.filtroFecha = '';
    this.cargarTurnos();
  }
}