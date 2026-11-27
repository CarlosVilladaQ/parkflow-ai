package com.parkflow.backend.service;

import com.parkflow.backend.dto.ActualizarEstadoUsuarioRequest;
import com.parkflow.backend.dto.CrearUsuarioRequest;
import com.parkflow.backend.dto.ResetPasswordRequest;
import com.parkflow.backend.dto.UsuarioResponse;
import com.parkflow.backend.model.Usuario;
import com.parkflow.backend.repository.UsuarioRepository;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;

@Service
public class UsuarioService {

    private static final ZoneId ZONA_COLOMBIA = ZoneId.of("America/Bogota");

    private final UsuarioRepository usuarioRepo;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepo, PasswordEncoder passwordEncoder) {
        this.usuarioRepo = usuarioRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listarUsuarios() {
        return usuarioRepo.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(UsuarioResponse::from)
                .toList();
    }

    @Transactional
    public UsuarioResponse crearUsuario(CrearUsuarioRequest request) {
        String normalizado = request.username().trim().toLowerCase(Locale.ROOT);
        if (usuarioRepo.findByUsername(normalizado).isPresent()) {
            throw new IllegalStateException("El nombre de usuario '" + request.username() + "' ya existe.");
        }

        Usuario usuario = new Usuario();
        usuario.setNombreCompleto(request.nombreCompleto().trim());
        usuario.setUsername(normalizado);
        usuario.setPasswordHash(passwordEncoder.encode(request.password()));
        usuario.setRol(request.rol());
        usuario.setActivo(true);
        usuario.setFechaCreacion(OffsetDateTime.now(ZONA_COLOMBIA));

        return UsuarioResponse.from(usuarioRepo.save(usuario));
    }

    @Transactional
    public UsuarioResponse cambiarEstado(Long id, ActualizarEstadoUsuarioRequest request) {
        Usuario usuario = usuarioRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado con ID: " + id));

        boolean nuevoEstado = (request != null && request.activo() != null)
                ? request.activo()
                : !usuario.isActivo();

        usuario.setActivo(nuevoEstado);
        return UsuarioResponse.from(usuarioRepo.save(usuario));
    }

    @Transactional
    public UsuarioResponse resetearPassword(Long id, ResetPasswordRequest request) {
        Usuario usuario = usuarioRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado con ID: " + id));

        usuario.setPasswordHash(passwordEncoder.encode(request.password()));
        return UsuarioResponse.from(usuarioRepo.save(usuario));
    }
}
