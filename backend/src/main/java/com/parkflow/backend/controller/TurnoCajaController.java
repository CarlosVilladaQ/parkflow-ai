package com.parkflow.backend.controller;

import com.parkflow.backend.dto.*;
import com.parkflow.backend.service.TurnoCajaService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
public class TurnoCajaController {

    private final TurnoCajaService turnoCajaService;

    public TurnoCajaController(TurnoCajaService turnoCajaService) {
        this.turnoCajaService = turnoCajaService;
    }

    @GetMapping("/api/turnos/mi-turno")
    public ResponseEntity<MiTurnoResponse> obtenerMiTurno(Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return turnoCajaService.obtenerMiTurno(username)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/api/turnos/abrir")
    public ResponseEntity<TurnoCajaResponse> abrirTurno(
            @Valid @RequestBody AbrirTurnoRequest request,
            Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(turnoCajaService.abrirTurno(username, request));
    }

    @PostMapping("/api/turnos/cerrar")
    public ResponseEntity<TurnoCajaResponse> cerrarTurno(
            @Valid @RequestBody CerrarTurnoRequest request,
            Authentication authentication) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(turnoCajaService.cerrarTurno(username, request));
    }

    @GetMapping("/api/admin/turnos")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ResumenTurnosAdminResponse> listarTurnosAdmin(
            @RequestParam(required = false) Long usuarioId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return ResponseEntity.ok(turnoCajaService.listarTurnosAdmin(usuarioId, fecha));
    }
}
