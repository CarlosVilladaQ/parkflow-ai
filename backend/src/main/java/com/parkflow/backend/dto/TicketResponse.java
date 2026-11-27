package com.parkflow.backend.dto;

import com.parkflow.backend.model.Ticket;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record TicketResponse(
        Long id,
        String placa,
        String tipoVehiculo,
        OffsetDateTime horaEntrada,
        OffsetDateTime horaSalida,
        BigDecimal totalPagado,
        String estado,
        String codigoTicket,
        Long turnoId,
        Long usuarioCobroId
) {
    public TicketResponse(Long id, String placa, String tipoVehiculo, OffsetDateTime horaEntrada,
                          OffsetDateTime horaSalida, BigDecimal totalPagado, String estado) {
        this(id, placa, tipoVehiculo, horaEntrada, horaSalida, totalPagado, estado, null, null, null);
    }

    public static TicketResponse from(Ticket ticket) {
        return new TicketResponse(
                ticket.getId(),
                ticket.getPlaca(),
                ticket.getTipoVehiculo(),
                ticket.getHoraEntrada(),
                ticket.getHoraSalida(),
                ticket.getTotalPagado(),
                ticket.getEstado(),
                ticket.getCodigoTicket(),
                ticket.getTurno() != null ? ticket.getTurno().getId() : null,
                ticket.getUsuarioCobro() != null ? ticket.getUsuarioCobro().getId() : null
        );
    }
}

