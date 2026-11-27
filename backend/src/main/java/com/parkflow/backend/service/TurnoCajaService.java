package com.parkflow.backend.service;

import com.parkflow.backend.dto.*;
import com.parkflow.backend.model.EstadoTurno;
import com.parkflow.backend.model.TurnoCaja;
import com.parkflow.backend.model.Usuario;
import com.parkflow.backend.repository.TicketRepository;
import com.parkflow.backend.repository.TurnoCajaRepository;
import com.parkflow.backend.repository.UsuarioRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

@Service
public class TurnoCajaService {

    private static final ZoneId ZONA_COLOMBIA = ZoneId.of("America/Bogota");

    private final TurnoCajaRepository turnoCajaRepo;
    private final UsuarioRepository usuarioRepo;
    private final TicketRepository ticketRepo;

    public TurnoCajaService(TurnoCajaRepository turnoCajaRepo,
                            UsuarioRepository usuarioRepo,
                            TicketRepository ticketRepo) {
        this.turnoCajaRepo = turnoCajaRepo;
        this.usuarioRepo = usuarioRepo;
        this.ticketRepo = ticketRepo;
    }

    @Transactional(readOnly = true)
    public Optional<MiTurnoResponse> obtenerMiTurno(String username) {
        Usuario usuario = obtenerUsuario(username);
        return turnoCajaRepo.findByUsuarioIdAndEstado(usuario.getId(), EstadoTurno.ABIERTO)
                .map(turno -> {
                    List<TicketResponse> tickets = ticketRepo.findByTurnoIdOrderByHoraSalidaDesc(turno.getId())
                            .stream().map(TicketResponse::from).toList();
                    return MiTurnoResponse.from(turno, tickets);
                });
    }

    @Transactional
    public TurnoCajaResponse abrirTurno(String username, AbrirTurnoRequest request) {
        Usuario usuario = obtenerUsuario(username);
        if (turnoCajaRepo.findByUsuarioIdAndEstado(usuario.getId(), EstadoTurno.ABIERTO).isPresent()) {
            throw new IllegalStateException("El usuario ya tiene un turno de caja abierto.");
        }

        TurnoCaja turno = new TurnoCaja();
        turno.setUsuario(usuario);
        turno.setFechaApertura(OffsetDateTime.now(ZONA_COLOMBIA));
        turno.setBaseInicial(request.baseInicial());
        turno.setTotalRecaudadoSistema(BigDecimal.ZERO);
        turno.setEstado(EstadoTurno.ABIERTO);

        return TurnoCajaResponse.from(turnoCajaRepo.save(turno));
    }

    @Transactional
    public TurnoCajaResponse cerrarTurno(String username, CerrarTurnoRequest request) {
        Usuario usuario = obtenerUsuario(username);
        TurnoCaja turno = turnoCajaRepo.findByUsuarioIdAndEstado(usuario.getId(), EstadoTurno.ABIERTO)
                .orElseThrow(() -> new IllegalStateException("No hay un turno abierto para cerrar."));

        BigDecimal base = turno.getBaseInicial() != null ? turno.getBaseInicial() : BigDecimal.ZERO;
        BigDecimal recaudado = turno.getTotalRecaudadoSistema() != null ? turno.getTotalRecaudadoSistema() : BigDecimal.ZERO;
        BigDecimal esperado = base.add(recaudado);
        BigDecimal declarado = request.efectivoDeclarado();
        BigDecimal diferencia = declarado.subtract(esperado);

        turno.setEfectivoDeclarado(declarado);
        turno.setDiferencia(diferencia);
        turno.setObservaciones(request.observaciones());
        turno.setFechaCierre(OffsetDateTime.now(ZONA_COLOMBIA));
        turno.setEstado(EstadoTurno.CERRADO);

        return TurnoCajaResponse.from(turnoCajaRepo.save(turno));
    }

    @Transactional(readOnly = true)
    public ResumenTurnosAdminResponse listarTurnosAdmin(Long usuarioId, LocalDate fecha) {
        Specification<TurnoCaja> spec = (root, query, cb) -> cb.conjunction();
        if (usuarioId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("usuario").get("id"), usuarioId));
        }
        if (fecha != null) {
            OffsetDateTime desde = fecha.atStartOfDay(ZONA_COLOMBIA).toOffsetDateTime();
            OffsetDateTime hasta = fecha.plusDays(1).atStartOfDay(ZONA_COLOMBIA).toOffsetDateTime();
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("fechaApertura"), desde));
            spec = spec.and((root, query, cb) -> cb.lessThan(root.get("fechaApertura"), hasta));
        }

        List<TurnoCaja> turnos = turnoCajaRepo.findAll(spec, Sort.by(Sort.Direction.DESC, "fechaApertura"));
        BigDecimal totalBase = turnos.stream().map(t -> t.getBaseInicial() != null ? t.getBaseInicial() : BigDecimal.ZERO).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalRecaudado = turnos.stream().map(t -> t.getTotalRecaudadoSistema() != null ? t.getTotalRecaudadoSistema() : BigDecimal.ZERO).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDeclarado = turnos.stream().map(t -> t.getEfectivoDeclarado() != null ? t.getEfectivoDeclarado() : BigDecimal.ZERO).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDiferencia = turnos.stream().map(t -> t.getDiferencia() != null ? t.getDiferencia() : BigDecimal.ZERO).reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ResumenTurnosAdminResponse(totalBase, totalRecaudado, totalDeclarado, totalDiferencia, turnos.size(), turnos.stream().map(TurnoCajaResponse::from).toList());
    }

    private Usuario obtenerUsuario(String username) {
        if (username == null || username.isBlank()) {
            throw new IllegalStateException("Usuario no autenticado.");
        }
        return usuarioRepo.findByUsername(username.trim().toLowerCase())
                .orElseThrow(() -> new IllegalStateException("Usuario no encontrado: " + username));
    }
}
