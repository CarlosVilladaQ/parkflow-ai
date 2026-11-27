import { Component, ElementRef, Input, OnChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import JsBarcode from 'jsbarcode';

export interface TicketPrintData {
  codigoTicket: string;
  placa: string;
  tipoVehiculo: string;
  horaEntrada: string;
  horaSalida: string | null;
  valorPagado: number | null;
  nombreOperario: string;
  tipoComprobante: 'TICKET_INGRESO' | 'RECIBO_PAGO';
}

@Component({
  selector: 'app-ticket-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (data) {
      <div class="tirilla-termica" id="area-impresion-ticket">
        <div class="t-header">
          <div class="t-titulo">PARKFLOW AI</div>
          <div class="t-subtitulo">PARQUEADERO AUTOMATIZADO</div>
          <div class="t-tipo">
            {{ data.tipoComprobante === 'RECIBO_PAGO' ? 'RECIBO DE PAGO' : 'TICKET DE INGRESO' }}
          </div>
        </div>

        <div class="t-placa-box">
          <span class="t-placa-lbl">PLACA</span>
          <span class="t-placa-val">{{ data.placa }}</span>
        </div>

        <div class="t-detalle">
          <div class="t-row">
            <span>VEHÍCULO:</span>
            <strong>{{ data.tipoVehiculo }}</strong>
          </div>
          <div class="t-row">
            <span>INGRESO:</span>
            <span>{{ data.horaEntrada | date:'dd/MM/yyyy HH:mm':'America/Bogota' }}</span>
          </div>

          @if (data.tipoComprobante === 'RECIBO_PAGO' && data.horaSalida) {
            <div class="t-row">
              <span>SALIDA:</span>
              <span>{{ data.horaSalida | date:'dd/MM/yyyy HH:mm':'America/Bogota' }}</span>
            </div>
            <div class="t-row">
              <span>TIEMPO:</span>
              <span>{{ calcularTiempoTranscurrido(data.horaEntrada, data.horaSalida) }}</span>
            </div>
            <div class="t-total">
              <span>TOTAL PAGADO:</span>
              <strong>{{ (data.valorPagado ?? 0) | currency:'COP':'symbol-narrow':'1.0-0' }}</strong>
            </div>
          }

          <div class="t-row">
            <span>OPERARIO:</span>
            <span>{{ data.nombreOperario }}</span>
          </div>
        </div>

        <div class="t-barcode">
          <svg #barcodeSvg></svg>
          <div class="t-codigo-txt">{{ data.codigoTicket }}</div>
        </div>

        <div class="t-footer">
          Conserve este ticket para su salida.<br />
          ¡Gracias por su visita!
        </div>
      </div>
    }
  `,
  styles: [`
    .tirilla-termica {
      width: 100%;
      max-width: 72mm;
      margin: 0 auto;
      padding: 4mm 2mm;
      background: #ffffff;
      color: #000000;
      font-family: 'Courier New', Courier, monospace;
      font-size: 12px;
      line-height: 1.35;
      border: 1px dashed #94a3b8;
      box-sizing: border-box;
    }
    .t-header {
      text-align: center;
      border-bottom: 1px dashed #000;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    .t-titulo {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 1px;
    }
    .t-subtitulo {
      font-size: 10px;
    }
    .t-tipo {
      margin-top: 4px;
      font-weight: 700;
      font-size: 13px;
      border-top: 1px solid #000;
      border-bottom: 1px solid #000;
      padding: 2px 0;
    }
    .t-placa-box {
      text-align: center;
      margin: 8px 0;
      padding: 4px;
      border: 2px solid #000;
    }
    .t-placa-lbl {
      display: block;
      font-size: 10px;
      font-weight: 700;
    }
    .t-placa-val {
      font-size: 24px;
      font-weight: 900;
      letter-spacing: 2px;
    }
    .t-detalle {
      border-bottom: 1px dashed #000;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    .t-row {
      display: flex;
      justify-content: space-between;
      margin: 3px 0;
    }
    .t-total {
      display: flex;
      justify-content: space-between;
      margin-top: 6px;
      padding-top: 4px;
      border-top: 1px solid #000;
      font-size: 14px;
      font-weight: 700;
    }
    .t-barcode {
      text-align: center;
      margin: 6px 0;
    }
    .t-barcode svg {
      max-width: 100%;
      height: auto;
    }
    .t-codigo-txt {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
    }
    .t-footer {
      text-align: center;
      font-size: 10px;
      margin-top: 6px;
    }
  `]
})
export class TicketPrintComponent implements OnChanges {
  @Input() data: TicketPrintData | null = null;
  @ViewChild('barcodeSvg') barcodeSvg?: ElementRef<SVGSVGElement>;

  ngOnChanges(): void {
    if (this.data?.codigoTicket) {
      setTimeout(() => this.generarCodigoBarras(), 0);
    }
  }

  private generarCodigoBarras(): void {
    if (!this.barcodeSvg?.nativeElement || !this.data?.codigoTicket) return;
    try {
      JsBarcode(this.barcodeSvg.nativeElement, this.data.codigoTicket, {
        format: 'CODE128',
        width: 1.8,
        height: 44,
        displayValue: false,
        margin: 2
      });
    } catch {
      // Fallback silencioso si el código contiene caracteres no soportados
    }
  }

  calcularTiempoTranscurrido(inicioIso: string, finIso: string): string {
    const inicio = new Date(inicioIso).getTime();
    const fin = new Date(finIso).getTime();
    const diffMin = Math.max(1, Math.floor((fin - inicio) / 60000));
    const horas = Math.floor(diffMin / 60);
    const minutos = diffMin % 60;
    return horas > 0 ? `${horas}h ${minutos}m` : `${minutos} min`;
  }
}