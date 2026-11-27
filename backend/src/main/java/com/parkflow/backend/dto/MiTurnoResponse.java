package com.parkflow.backend.dto;

import com.parkflow.backend.model.TurnoCaja;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record MiTurnoResponse(
        Long id,
        Long usuarioId,
        String username,
        OffsetDateTime fechaApertura,
        BigDecimal baseInicial,
        BigDecimal totalRecaudadoSistema,
        String estado,
        List<TicketResponse> tickets
) {
    public static MiTurnoResponse from(TurnoCaja turno, List<TicketResponse> tickets) {
        return new MiTurnoResponse(
                turno.getId(),
                turno.getUsuario().getId(),
                turno.getUsuario().getUsername(),
                turno.getFechaApertura(),
                turno.getBaseInicial(),
                turno.getTotalRecaudadoSistema() != null ? turno.getTotalRecaudadoSistema() : BigDecimal.ZERO,
                turno.getEstado().name(),
                tickets
        );
    }
}
