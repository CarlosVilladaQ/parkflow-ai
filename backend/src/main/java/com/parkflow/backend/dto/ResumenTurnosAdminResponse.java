package com.parkflow.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record ResumenTurnosAdminResponse(
        BigDecimal totalBaseInicial,
        BigDecimal totalRecaudadoSistema,
        BigDecimal totalEfectivoDeclarado,
        BigDecimal totalDiferencia,
        long totalTurnos,
        List<TurnoCajaResponse> turnos
) {}
