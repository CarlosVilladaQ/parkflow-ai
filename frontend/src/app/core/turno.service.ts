import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Ticket } from '../parkflow.service';

export interface MiTurno {
  id: number;
  usuarioId: number;
  username: string;
  fechaApertura: string;
  baseInicial: number;
  totalRecaudadoSistema: number;
  estado: string;
  tickets: Ticket[];
}

export interface TurnoCajaResponse {
  id: number;
  usuarioId: number;
  username: string;
  fechaApertura: string;
  fechaCierre: string | null;
  baseInicial: number;
  totalRecaudadoSistema: number;
  totalEsperado: number;
  efectivoDeclarado: number | null;
  diferencia: number | null;
  observaciones: string | null;
  estado: string;
}

@Injectable({ providedIn: 'root' })
export class TurnoService {
  private http = inject(HttpClient);

  /** Turno ABIERTO del operario actual (null si no tiene turno abierto). */
  turnoActivo = signal<MiTurno | null>(null);

  /** Indica si ya se consultó al backend el estado del turno. */
  turnoCargado = signal(false);

  /** Control de visibilidad de los modales de turno. */
  mostrarModalApertura = signal(false);
  mostrarModalCierre = signal(false);

  /** Resumen del cuadre tras cerrar el turno (esperado/declarado/diferencia). */
  resumenCierre = signal<TurnoCajaResponse | null>(null);

  estaAbierto = computed(() => this.turnoActivo()?.estado === 'ABIERTO');

  cargarMiTurno(): void {
    this.http.get<MiTurno | null>('/api/turnos/mi-turno').subscribe({
      next: (turno) => {
        this.turnoActivo.set(turno ?? null);
        this.turnoCargado.set(true);
      },
      error: () => {
        this.turnoActivo.set(null);
        this.turnoCargado.set(true);
      }
    });
  }

  abrirTurno(baseInicial: number): Observable<TurnoCajaResponse> {
    return this.http.post<TurnoCajaResponse>('/api/turnos/abrir', { baseInicial }).pipe(
      tap((res) => {
        this.turnoActivo.set({
          id: res.id,
          usuarioId: res.usuarioId,
          username: res.username,
          fechaApertura: res.fechaApertura,
          baseInicial: res.baseInicial,
          totalRecaudadoSistema: res.totalRecaudadoSistema,
          estado: res.estado,
          tickets: []
        });
        this.turnoCargado.set(true);
        this.mostrarModalApertura.set(false);
      })
    );
  }

  cerrarTurno(efectivoDeclarado: number, observaciones: string): Observable<TurnoCajaResponse> {
    return this.http
      .post<TurnoCajaResponse>('/api/turnos/cerrar', { efectivoDeclarado, observaciones })
      .pipe(
        tap((res) => {
          this.resumenCierre.set(res);
          this.mostrarModalCierre.set(false);
          this.turnoActivo.set(null);
        })
      );
  }

  /** Cierra el modal de resumen y refresca el estado del turno. */
  cerrarResumen(): void {
    this.resumenCierre.set(null);
    this.turnoCargado.set(false);
    this.cargarMiTurno();
  }
}