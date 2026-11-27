import { Component, computed, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { TurnoService } from './core/turno.service';
import { NavbarComponent } from './shared/navbar/navbar.component';
import { TurnoModalsComponent } from './shared/turno-modals/turno-modals.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, TurnoModalsComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private auth = inject(AuthService);
  private turno = inject(TurnoService);

  /** Muestra la barra superior solo cuando hay sesión iniciada. */
  mostrarNavbar = computed(() => this.auth.isAuthenticated());

  constructor() {
    // Cargar el turno del operario cuando cambia el estado de autenticación
    // (se dispara al iniciar o cerrar sesión).
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.turno.cargarMiTurno();
      } else {
        this.turno.turnoActivo.set(null);
        this.turno.turnoCargado.set(false);
        this.turno.resumenCierre.set(null);
      }
    });
  }
}
