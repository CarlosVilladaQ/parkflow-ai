import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { TurnoCajaResponse, TurnoService } from '../../core/turno.service';

@Component({
  selector: 'app-turno-modals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (turno.mostrarModalApertura()) {
      <div class="modal-backdrop">
        <div class="modal-box">
          <h3>Apertura de Turno de Caja</h3>
          <p class="desc">Debes registrar la base inicial en efectivo antes de operar entradas o salidas.</p>

          <label for="baseInicial">Base Inicial (COP)</label>
          <input
            id="baseInicial"
            type="number"
            min="0"
            step="1000"
            [(ngModel)]="baseInicial"
          />

          @if (errorModal()) {
            <p class="error">{{ errorModal() }}</p>
          }

          <div class="actions">
            <button type="button" class="btn-primary" [disabled]="procesando()" (click)="confirmarApertura()">
              {{ procesando() ? 'Abriendo...' : 'Abrir Turno' }}
            </button>
          </div>
        </div>
      </div>
    }

    @if (turno.mostrarModalCierre()) {
      <div class="modal-backdrop">
        <div class="modal-box">
          <h3>Cierre y Arqueo de Caja</h3>

          @if (!resumenCierre()) {
            <p class="desc">Cuenta el efectivo físico en caja e ingrésalo para realizar el cuadre.</p>

            <label for="efectivoDeclarado">Efectivo Declarado en Caja (COP)</label>
            <input
              id="efectivoDeclarado"
              type="number"
              min="0"
              step="1000"
              [(ngModel)]="efectivoDeclarado"
            />

            <label for="observaciones">Observaciones (opcional)</label>
            <textarea
              id="observaciones"
              rows="2"
              [(ngModel)]="observaciones"
              placeholder="Novedades del turno..."
            ></textarea>

            @if (errorModal()) {
              <p class="error">{{ errorModal() }}</p>
            }

            <div class="actions">
              <button type="button" class="btn-secondary" (click)="cerrarModalArqueo()">Cancelar</button>
              <button type="button" class="btn-danger" [disabled]="procesando()" (click)="confirmarCierre()">
                {{ procesando() ? 'Cerrando...' : 'Confirmar Cierre' }}
              </button>
            </div>
          } @else {
            <div class="cuadre-resumen">
              <p><strong>Total Esperado:</strong> {{ resumenCierre()!.totalEsperado | currency:'COP':'symbol-narrow':'1.0-0' }}</p>
              <p><strong>Efectivo Declarado:</strong> {{ resumenCierre()!.efectivoDeclarado | currency:'COP':'symbol-narrow':'1.0-0' }}</p>
              <p><strong>Diferencia:</strong> {{ resumenCierre()!.diferencia | currency:'COP':'symbol-narrow':'1.0-0' }}</p>
            </div>
            <div class="actions">
              <button type="button" class="btn-primary" (click)="finalizarResumen()">Aceptar</button>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(2, 6, 23, 0.78);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }
    .modal-box {
      width: 100%;
      max-width: 420px;
      background: #1e293b;
      color: #f8fafc;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 1.5rem;
    }
    h3 { margin: 0 0 0.5rem; color: #38bdf8; }
    .desc { color: #94a3b8; font-size: 0.88rem; margin-bottom: 1rem; }
    label { display: block; font-size: 0.85rem; margin: 0.6rem 0 0.3rem; color: #cbd5e1; }
    input, textarea {
      width: 100%;
      padding: 0.6rem;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #0f172a;
      color: #f8fafc;
      box-sizing: border-box;
    }
    .cuadre-resumen {
      background: #0f172a;
      padding: 1rem;
      border-radius: 8px;
      border: 1px solid #334155;
      margin: 1rem 0;
    }
    .actions { display: flex; justify-content: flex-end; gap: 0.6rem; margin-top: 1.25rem; }
    button { padding: 0.6rem 1rem; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .btn-primary { background: #0284c7; color: #fff; }
    .btn-secondary { background: #334155; color: #f8fafc; }
    .btn-danger { background: #dc2626; color: #fff; }
    .error { color: #fca5a5; font-size: 0.85rem; margin-top: 0.6rem; }
  `]
})
export class TurnoModalsComponent {
  turno = inject(TurnoService);
  private auth = inject(AuthService);
  private router = inject(Router);

  baseInicial = 0;
  efectivoDeclarado = 0;
  observaciones = '';
  procesando = signal(false);
  errorModal = signal('');
  resumenCierre = signal<TurnoCajaResponse | null>(null);

  confirmarApertura(): void {
    if (this.baseInicial === null || this.baseInicial < 0) {
      this.errorModal.set('Ingresa una base inicial válida mayor o igual a 0.');
      return;
    }
    this.procesando.set(true);
    this.errorModal.set('');

    this.turno.abrirTurno(this.baseInicial).subscribe({
      next: () => {
        this.procesando.set(false);
        this.turno.mostrarModalApertura.set(false);
      },
      error: (err: unknown) => {
        this.procesando.set(false);
        const msg = (err as { error?: { message?: string } })?.error?.message;
        this.errorModal.set(msg || 'No se pudo abrir el turno.');
      }
    });
  }

  cerrarModalArqueo(): void {
    this.errorModal.set('');
    this.resumenCierre.set(null);
    this.turno.mostrarModalCierre.set(false);
  }

  confirmarCierre(): void {
    if (this.efectivoDeclarado === null || this.efectivoDeclarado < 0) {
      this.errorModal.set('Ingresa un monto de efectivo válido.');
      return;
    }
    this.procesando.set(true);
    this.errorModal.set('');

    this.turno.cerrarTurno(this.efectivoDeclarado, this.observaciones).subscribe({
      next: (res) => {
        this.procesando.set(false);
        this.resumenCierre.set(res);
      },
      error: (err: unknown) => {
        this.procesando.set(false);
        const msg = (err as { error?: { message?: string } })?.error?.message;
        this.errorModal.set(msg || 'No se pudo cerrar el turno.');
      }
    });
  }

  finalizarResumen(): void {
    this.resumenCierre.set(null);
    this.observaciones = '';
    this.efectivoDeclarado = 0;
    this.turno.mostrarModalCierre.set(false);

    if (this.auth.isAdmin()) {
      this.router.navigate(['/admin/turnos']);
    } else {
      this.auth.logout();
    }
  }
}