package com.parkflow.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record AbrirTurnoRequest(
        @NotNull(message = "La base inicial es obligatoria")
        @DecimalMin(value = "0.0", message = "La base inicial no puede ser negativa")
        BigDecimal baseInicial
) {}
