package com.parkflow.backend.dto;

import com.parkflow.backend.model.Usuario;

import java.time.OffsetDateTime;

public record UsuarioResponse(
        Long id,
        String nombreCompleto,
        String username,
        String rol,
        boolean activo,
        OffsetDateTime fechaCreacion
) {
    public static UsuarioResponse from(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNombreCompleto(),
                usuario.getUsername(),
                usuario.getRol().name(),
                usuario.isActivo(),
                usuario.getFechaCreacion()
        );
    }
}
