import { Component, OnInit, inject, signal, computed, effect, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ParkflowService, Disponibilidad, Ticket } from '../../parkflow.service';
import { AuthService } from '../../core/auth.service';
import { TurnoService } from '../../core/turno.service';
import { TicketPrintComponent, TicketPrintData } from '../../shared/ticket-print/ticket-print.component';

@Component({
  selector: 'app-operacion',
  standalone: true,
  imports: [CommonModule, FormsModule, TicketPrintComponent],
  templateUrl: './operacion.html',
  styleUrl: './operacion.css'
})
export class OperacionComponent implements OnInit {
  private parkflow = inject(ParkflowService);
  private auth = inject(AuthService);
  turno = inject(TurnoService);

  @ViewChild('salidaInput') salidaInput?: ElementRef<HTMLInputElement>;
  @ViewChild('entradaInput') entradaInput?: ElementRef<HTMLInputElement>;

  dispCarros = signal<Disponibilidad | null>(null);
  dispMotos = signal<Disponibilidad | null>(null);
  ticketsActivos = signal<Ticket[]>([]);
  historialSalidas = signal<Ticket[]>([]);

  totalCaja = computed(() =>
    this.historialSalidas().reduce((suma, t) => suma + (t.totalPagado || 0), 0)
  );

  // Entradas
  nuevaPlaca = signal('');
  registrandoEntrada = signal(false);

  // Salidas / Lector código de barras USB HID
  busquedaSalida = signal('');
  procesandoSalida = signal(false);

  // Impresión térmica
  autoPrint = signal(true);
  ultimoTicketProcesado = signal<Ticket | null>(null);
  ticketParaImprimir = signal<TicketPrintData | null>(null);

  alertaOperacion = signal('');
  errorOperacion = signal('');

  tipoDetectado = computed(() => {
    const p = this.nuevaPlaca().trim().toUpperCase();
    if (p.length < 4) return null;
    if (/[A-Z]$/.test(p) || /^[A-Z]{2,3}\d{2}$/.test(p)) return 'MOTO';
    if (/\d{3}$/.test(p)) return 'CARRO';
    return null;
  });

  mensajeUsuario = '';
  cargandoChat = signal(false);
  mensajesChat = signal<{ emisor: 'usuario' | 'agente'; texto: string }[]>([
    { emisor: 'agente', texto: '¡Hola! Soy el asistente de ParkFlow AI. Pregúntame por cupos, tarifas o dime si quieres reservar un espacio.' }
  ]);

  private yaMostroApertura = false;

  constructor() {
    effect(() => {
      const cargado = this.turno.turnoCargado();
      const activo = this.turno.turnoActivo();
      if (cargado && !activo && !this.yaMostroApertura) {
        this.yaMostroApertura = true;
        this.turno.mostrarModalApertura.set(true);
      }
      if (activo) {
        this.yaMostroApertura = false;
      }
    });
  }

  ngOnInit(): void {
    this.recargarDatos();
    this.enfocarSalida();
  }

  recargarDatos(): void {
    this.parkflow.obtenerDisponibilidad('CARRO').subscribe(d => this.dispCarros.set(d));
    this.parkflow.obtenerDisponibilidad('MOTO').subscribe(d => this.dispMotos.set(d));
    this.parkflow.listarActivos().subscribe(t => this.ticketsActivos.set(t));
    this.parkflow.listarHistorial().subscribe(h => this.historialSalidas.set(h));
  }

  ingresarVehiculo(): void {
    const placa = this.nuevaPlaca().trim().toUpperCase();
    if (!placa || this.registrandoEntrada()) return;

    this.registrandoEntrada.set(true);
    this.errorOperacion.set('');
    this.alertaOperacion.set('');

    this.parkflow.registrarEntrada(placa).subscribe({
      next: (ticket) => {
        this.alertaOperacion.set(`Ingreso registrado: ${ticket.placa} (${ticket.tipoVehiculo}) - Ticket ${ticket.codigoTicket || ''}`);
        this.ultimoTicketProcesado.set(ticket);
        this.nuevaPlaca.set('');
        this.registrandoEntrada.set(false);
        this.recargarDatos();

        if (this.autoPrint()) {
          this.imprimirTicket(ticket, 'TICKET_INGRESO');
        }
        this.enfocarSalida();
      },
      error: (err) => {
        this.errorOperacion.set(err.error?.message || err.error?.detail || 'Error al registrar el ingreso');
        this.registrandoEntrada.set(false);
        this.enfocarEntrada();
      }
    });
  }

  onSalidaEnter(): void {
    const valor = this.busquedaSalida().trim().toUpperCase();
    if (!valor || this.procesandoSalida()) return;
    this.darSalida(valor);
  }

  darSalida(identificador: string): void {
    const valor = identificador.trim().toUpperCase();
    if (!valor || this.procesandoSalida()) return;

    this.procesandoSalida.set(true);
    this.errorOperacion.set('');
    this.alertaOperacion.set('');

    this.parkflow.registrarSalida(valor).subscribe({
      next: (ticket) => {
        this.alertaOperacion.set(`Salida liquidada: ${ticket.placa} — Cobrado: $${ticket.totalPagado} COP`);
        this.ultimoTicketProcesado.set(ticket);
        this.busquedaSalida.set('');
        this.procesandoSalida.set(false);
        this.recargarDatos();

        if (this.autoPrint()) {
          this.imprimirTicket(ticket, 'RECIBO_PAGO');
        }
        this.enfocarSalida();
      },
      error: (err) => {
        this.errorOperacion.set(err.error?.message || err.error?.detail || 'No se encontró ticket activo para esa placa o código');
        this.procesandoSalida.set(false);
        this.enfocarSalida();
      }
    });
  }

  limpiarSalida(): void {
    this.busquedaSalida.set('');
    this.errorOperacion.set('');
    this.alertaOperacion.set('');
    this.enfocarSalida();
  }

  toggleAutoPrint(): void {
    this.autoPrint.update(v => !v);
  }

  reimprimirUltimoTicket(): void {
    const ticket = this.ultimoTicketProcesado();
    if (!ticket) {
      this.errorOperacion.set('Aún no hay ningún ticket registrado en esta sesión para reimprimir.');
      return;
    }
    const esSalida = ticket.estado === 'PAGADO' || ticket.horaSalida !== null;
    this.imprimirTicket(ticket, esSalida ? 'RECIBO_PAGO' : 'TICKET_INGRESO');
    this.alertaOperacion.set(`Reimprimiendo comprobante de ${ticket.placa}...`);
  }

  private imprimirTicket(ticket: Ticket, tipo: 'TICKET_INGRESO' | 'RECIBO_PAGO'): void {
    const codigo = ticket.codigoTicket || `PF-${String(ticket.id).padStart(6, '0')}`;
    const operario = this.auth.currentUser()?.nombre || 'Operario';

    this.ticketParaImprimir.set({
      codigoTicket: codigo,
      placa: ticket.placa,
      tipoVehiculo: ticket.tipoVehiculo,
      horaEntrada: ticket.horaEntrada,
      horaSalida: ticket.horaSalida,
      valorPagado: ticket.totalPagado,
      nombreOperario: operario,
      tipoComprobante: tipo
    });

    // Esperar a que Angular renderice el SVG del código de barras en la vista previa
    setTimeout(() => {
      const svgEl = document.querySelector('#area-impresion-ticket svg');
      const svgMarkup = svgEl ? svgEl.outerHTML : '';

      const fEntrada = new Date(ticket.horaEntrada).toLocaleString('es-CO', {
        timeZone: 'America/Bogota',
        dateStyle: 'short',
        timeStyle: 'short'
      });

      let bloqueSalida = '';
      if (tipo === 'RECIBO_PAGO' && ticket.horaSalida) {
        const fSalida = new Date(ticket.horaSalida).toLocaleString('es-CO', {
          timeZone: 'America/Bogota',
          dateStyle: 'short',
          timeStyle: 'short'
        });
        const diffMin = Math.max(
          1,
          Math.floor((new Date(ticket.horaSalida).getTime() - new Date(ticket.horaEntrada).getTime()) / 60000)
        );
        const h = Math.floor(diffMin / 60);
        const m = diffMin % 60;
        const tiempoTxt = h > 0 ? `${h}h ${m}m` : `${m} min`;
        const valorFmt = Number(ticket.totalPagado ?? 0).toLocaleString('es-CO');

        bloqueSalida = `
          <div class="row"><span>SALIDA:</span><span>${fSalida}</span></div>
          <div class="row"><span>TIEMPO:</span><span>${tiempoTxt}</span></div>
          <div class="total"><span>TOTAL PAGADO:</span><strong>$${valorFmt}</strong></div>
        `;
      }

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (!doc) return;

      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8" />
          <style>
            @page { size: 80mm auto; margin: 0; }
            body {
              margin: 0;
              padding: 3mm;
              width: 72mm;
              font-family: 'Courier New', Courier, monospace;
              font-size: 12px;
              color: #000;
              background: #fff;
            }
            .center { text-align: center; }
            .titulo { font-size: 16px; font-weight: 700; }
            .tipo {
              margin: 4px 0 8px;
              padding: 2px 0;
              font-weight: 700;
              border-top: 1px solid #000;
              border-bottom: 1px solid #000;
            }
            .placa {
              border: 2px solid #000;
              padding: 4px;
              margin: 6px 0;
              text-align: center;
            }
            .placa span { display: block; font-size: 10px; font-weight: 700; }
            .placa strong { font-size: 24px; letter-spacing: 2px; }
            .row { display: flex; justify-content: space-between; margin: 3px 0; }
            .total {
              display: flex;
              justify-content: space-between;
              margin-top: 6px;
              padding-top: 4px;
              border-top: 1px solid #000;
              font-size: 14px;
              font-weight: 700;
            }
            .barcode { text-align: center; margin: 8px 0 4px; }
            .barcode svg { max-width: 100%; height: auto; }
            .footer {
              text-align: center;
              font-size: 10px;
              margin-top: 8px;
              border-top: 1px dashed #000;
              padding-top: 4px;
            }
          </style>
        </head>
        <body>
          <div class="center">
            <div class="titulo">PARKFLOW AI</div>
            <div>PARQUEADERO AUTOMATIZADO</div>
            <div class="tipo">${tipo === 'RECIBO_PAGO' ? 'RECIBO DE PAGO' : 'TICKET DE INGRESO'}</div>
          </div>
          <div class="placa">
            <span>PLACA</span>
            <strong>${ticket.placa}</strong>
          </div>
          <div class="row"><span>VEHÍCULO:</span><strong>${ticket.tipoVehiculo}</strong></div>
          <div class="row"><span>INGRESO:</span><span>${fEntrada}</span></div>
          ${bloqueSalida}
          <div class="row"><span>OPERARIO:</span><span>${operario}</span></div>
          <div class="barcode">
            ${svgMarkup}
            <div><strong>${codigo}</strong></div>
          </div>
          <div class="footer">Conserve este ticket para su salida.<br/>¡Gracias por su visita!</div>
        </body>
        </html>
      `);
      doc.close();

      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();

      setTimeout(() => {
        document.body.removeChild(iframe);
        this.enfocarSalida();
      }, 1000);
    }, 150);
  }

  private enfocarEntrada(): void {
    setTimeout(() => this.entradaInput?.nativeElement?.focus(), 50);
  }

  private enfocarSalida(): void {
    setTimeout(() => this.salidaInput?.nativeElement?.focus(), 50);
  }

  enviarChat(): void {
    if (!this.mensajeUsuario.trim() || this.cargandoChat()) return;
    const texto = this.mensajeUsuario;
    const historialPrevio = this.mensajesChat();
    this.mensajesChat.update(lista => [...lista, { emisor: 'usuario', texto }]);
    this.mensajeUsuario = '';
    this.cargandoChat.set(true);

    this.parkflow.enviarMensajeAgente(texto, historialPrevio).subscribe({
      next: (res) => {
        this.mensajesChat.update(lista => [...lista, { emisor: 'agente', texto: res.respuesta }]);
        this.cargandoChat.set(false);
        this.recargarDatos();
      },
      error: () => {
        this.mensajesChat.update(lista => [...lista, { emisor: 'agente', texto: 'Error conectando con el agente de IA. Verifica que el servidor Python esté activo.' }]);
        this.cargandoChat.set(false);
      }
    });
  }
}