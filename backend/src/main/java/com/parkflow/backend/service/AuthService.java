package com.parkflow.backend.service;

import com.parkflow.backend.dto.AuthResponse;
import com.parkflow.backend.dto.LoginRequest;
import com.parkflow.backend.dto.SetupAdminRequest;
import com.parkflow.backend.model.Rol;
import com.parkflow.backend.model.Usuario;
import com.parkflow.backend.repository.UsuarioRepository;
import com.parkflow.backend.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Locale;

@Service
public class AuthService {

    private static final ZoneId ZONA_COLOMBIA = ZoneId.of("America/Bogota");

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UsuarioRepository usuarioRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse setupAdmin(SetupAdminRequest request) {
        if (usuarioRepository.count() > 0) {
            throw new IllegalStateException("Ya existen usuarios. El alta inicial de administrador no está disponible.");
        }

        Usuario usuario = new Usuario();
        usuario.setNombreCompleto(request.nombreCompleto().trim());
        usuario.setUsername(normalizarUsername(request.username()));
        usuario.setPasswordHash(passwordEncoder.encode(request.password()));
        usuario.setRol(Rol.ADMIN);
        usuario.setActivo(true);
        usuario.setFechaCreacion(OffsetDateTime.now(ZONA_COLOMBIA));

        return responder(usuarioRepository.save(usuario));
    }

    public AuthResponse login(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByUsername(normalizarUsername(request.username()))
                .filter(u -> u.isActivo() && passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos"));
        return responder(usuario);
    }

    private AuthResponse responder(Usuario usuario) {
        return new AuthResponse(
                jwtService.generarToken(usuario),
                "Bearer",
                usuario.getId(),
                usuario.getUsername(),
                usuario.getNombreCompleto(),
                usuario.getRol().name()
        );
    }

    private String normalizarUsername(String username) {
        return username.trim().toLowerCase(Locale.ROOT);
    }
}
