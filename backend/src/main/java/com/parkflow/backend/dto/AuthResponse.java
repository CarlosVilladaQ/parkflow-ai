package com.parkflow.backend.dto;

public record AuthResponse(
        String token,
        String tipoToken,
        Long usuarioId,
        String username,
        String nombreCompleto,
        String rol
) {}
