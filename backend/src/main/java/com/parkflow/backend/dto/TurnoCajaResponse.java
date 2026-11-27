package com.parkflow.backend.dto;

import com.parkflow.backend.model.TurnoCaja;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record TurnoCajaResponse(
        Long id,
        Long usuarioId,
        String username,
        OffsetDateTime fechaApertura,
        OffsetDateTime fechaCierre,
        BigDecimal baseInicial,
        BigDecimal totalRecaudadoSistema,
        BigDecimal totalEsperado,
        BigDecimal efectivoDeclarado,
        BigDecimal diferencia,
        String observaciones,
        String estado
) {
    public static TurnoCajaResponse from(TurnoCaja turno) {
        BigDecimal base = turno.getBaseInicial() != null ? turno.getBaseInicial() : BigDecimal.ZERO;
        BigDecimal rec = turno.getTotalRecaudadoSistema() != null ? turno.getTotalRecaudadoSistema() : BigDecimal.ZERO;
        BigDecimal esperado = base.add(rec);

        return new TurnoCajaResponse(
                turno.getId(),
                turno.getUsuario().getId(),
                turno.getUsuario().getUsername(),
                turno.getFechaApertura(),
                turno.getFechaCierre(),
                turno.getBaseInicial(),
                turno.getTotalRecaudadoSistema(),
                esperado,
                turno.getEfectivoDeclarado(),
                turno.getDiferencia(),
                turno.getObservaciones(),
                turno.getEstado().name()
        );
    }
}

