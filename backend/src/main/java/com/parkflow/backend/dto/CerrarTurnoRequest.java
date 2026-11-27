package com.parkflow.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record CerrarTurnoRequest(
        @NotNull(message = "El efectivo declarado es obligatorio")
        @DecimalMin(value = "0.0", message = "El efectivo declarado no puede ser negativo")
        BigDecimal efectivoDeclarado,
        String observaciones
) {}
