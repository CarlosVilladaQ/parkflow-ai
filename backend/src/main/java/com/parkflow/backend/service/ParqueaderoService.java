package com.parkflow.backend.service;

import com.parkflow.backend.dto.DisponibilidadResponse;
import com.parkflow.backend.dto.EntradaRequest;
import com.parkflow.backend.dto.ReservaRequest;
import com.parkflow.backend.dto.TarifaResponse;
import com.parkflow.backend.dto.TicketResponse;
import com.parkflow.backend.model.ConfiguracionParqueadero;
import com.parkflow.backend.model.EstadoTurno;
import com.parkflow.backend.model.Reserva;
import com.parkflow.backend.model.Tarifa;
import com.parkflow.backend.model.Ticket;
import com.parkflow.backend.model.TurnoCaja;
import com.parkflow.backend.model.Usuario;
import com.parkflow.backend.repository.ConfiguracionRepository;
import com.parkflow.backend.repository.ReservaRepository;
import com.parkflow.backend.repository.TarifaRepository;
import com.parkflow.backend.repository.TicketRepository;
import com.parkflow.backend.repository.TurnoCajaRepository;
import com.parkflow.backend.repository.UsuarioRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class ParqueaderoService {

    private static final ZoneId ZONA_COLOMBIA = ZoneId.of("America/Bogota");

    private final ConfiguracionRepository configuracionRepo;
    private final TarifaRepository tarifaRepo;
    private final TicketRepository ticketRepo;
    private final ReservaRepository reservaRepo;
    private final TurnoCajaRepository turnoCajaRepo;
    private final UsuarioRepository usuarioRepo;

    public ParqueaderoService(ConfiguracionRepository configuracionRepo,
                              TarifaRepository tarifaRepo,
                              TicketRepository ticketRepo,
                              ReservaRepository reservaRepo,
                              TurnoCajaRepository turnoCajaRepo,
                              UsuarioRepository usuarioRepo) {
        this.configuracionRepo = configuracionRepo;
        this.tarifaRepo = tarifaRepo;
        this.ticketRepo = ticketRepo;
        this.reservaRepo = reservaRepo;
        this.turnoCajaRepo = turnoCajaRepo;
        this.usuarioRepo = usuarioRepo;
    }

    public DisponibilidadResponse consultarDisponibilidad(String tipoVehiculo) {
        String tipo = tipoVehiculo.toUpperCase();
        ConfiguracionParqueadero config = configuracionRepo.findAll().stream()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No existe configuración del parqueadero"));

        int totales = tipo.equals("CARRO") ? config.getCuposTotalesCarros() : config.getCuposTotalesMotos();
        int ocupados = (int) ticketRepo.countByTipoVehiculoAndEstado(tipo, "ACTIVO");
        int reservados = (int) reservaRepo.countByTipoVehiculoAndEstado(tipo, "CONFIRMADA");
        int disponibles = Math.max(0, totales - ocupados - reservados);

        return new DisponibilidadResponse(tipo, totales, ocupados, reservados, disponibles);
    }

    public String detectarTipoPorPlaca(String placa) {
        String p = placa.trim().toUpperCase();
        // Si termina en letra -> MOTO (ej. BUI41C)
        if (p.matches(".*[A-Z]$")) {
            return "MOTO";
        }
        // Si tiene letras seguidas de exactamente 2 dígitos al final -> MOTO (ej. ABC12)
        if (p.matches("^[A-Z]{2,3}\\d{2}$")) {
            return "MOTO";
        }
        // Si termina en 3 números -> CARRO (ej. ABC123)
        if (p.matches(".*\\d{3}$")) {
            return "CARRO";
        }
        throw new IllegalArgumentException("Formato de placa no válido: " + p + ". Ejemplos: ABC123 (Carro) o BUI41C / ABC12 (Moto)");
    }

    @Transactional
    public TicketResponse registrarEntrada(EntradaRequest request) {
        String placaNormalizada = request.placa().trim().toUpperCase();
        String tipo = (request.tipoVehiculo() != null && !request.tipoVehiculo().isBlank())
                ? request.tipoVehiculo().trim().toUpperCase()
                : detectarTipoPorPlaca(placaNormalizada);

        if (ticketRepo.findByPlacaAndEstado(placaNormalizada, "ACTIVO").isPresent()) {
            throw new IllegalArgumentException("El vehículo con placa " + placaNormalizada + " ya se encuentra dentro del parqueadero.");
        }

        DisponibilidadResponse disp = consultarDisponibilidad(tipo);
        if (disp.cuposDisponibles() <= 0) {
            throw new IllegalStateException("No hay cupos disponibles para " + tipo);
        }

        Ticket ticket = new Ticket();
        ticket.setPlaca(placaNormalizada);
        ticket.setTipoVehiculo(tipo);
        ticket.setHoraEntrada(OffsetDateTime.now(ZONA_COLOMBIA));
        ticket.setEstado("ACTIVO");

        Ticket guardado = ticketRepo.save(ticket);
        Long id = guardado.getId() != null ? guardado.getId() : 0L;
        guardado.setCodigoTicket("PF-" + String.format("%06d", id));
        guardado = ticketRepo.save(guardado);

        return TicketResponse.from(guardado);
    }

    @Transactional
    public TicketResponse registrarSalida(String identificador) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String username = (auth != null) ? auth.getName() : null;
        return registrarSalida(identificador, username);
    }

    @Transactional
    public TicketResponse registrarSalida(String identificador, String username) {
        if (username == null || username.isBlank() || "anonymousUser".equalsIgnoreCase(username)) {
            throw new IllegalStateException("Debe iniciar sesión y abrir un turno de caja para registrar salidas.");
        }

        Usuario usuario = usuarioRepo.findByUsername(username.trim().toLowerCase())
                .orElseThrow(() -> new IllegalStateException("Usuario autenticado no encontrado: " + username));

        TurnoCaja turno = turnoCajaRepo.findByUsuarioIdAndEstado(usuario.getId(), EstadoTurno.ABIERTO)
                .orElseThrow(() -> new IllegalStateException("El usuario no tiene un turno de caja abierto. Debe abrir turno primero."));

        String idNormalizado = identificador.trim().toUpperCase();
        Ticket ticket = ticketRepo.findByPlacaAndEstado(idNormalizado, "ACTIVO")
                .or(() -> ticketRepo.findByCodigoTicketAndEstado(idNormalizado, "ACTIVO"))
                .orElseThrow(() -> new IllegalArgumentException("No se encontró un ticket activo para la placa o código " + identificador));

        Tarifa tarifa = tarifaRepo.findByTipoVehiculoAndActivoTrue(ticket.getTipoVehiculo())
                .orElseThrow(() -> new IllegalStateException("No hay tarifa activa configurada para " + ticket.getTipoVehiculo()));

        OffsetDateTime ahora = OffsetDateTime.now(ZONA_COLOMBIA);
        BigDecimal total = calcularMonto(ticket.getHoraEntrada(), ahora, tarifa);

        ticket.setHoraSalida(ahora);
        ticket.setTotalPagado(total);
        ticket.setEstado("PAGADO");
        ticket.setTurno(turno);
        ticket.setUsuarioCobro(usuario);

        BigDecimal recaudadoActual = turno.getTotalRecaudadoSistema() != null ? turno.getTotalRecaudadoSistema() : BigDecimal.ZERO;
        turno.setTotalRecaudadoSistema(recaudadoActual.add(total));
        turnoCajaRepo.save(turno);

        return TicketResponse.from(ticketRepo.save(ticket));
    }

    public BigDecimal calcularMonto(OffsetDateTime entrada, OffsetDateTime salida, Tarifa tarifa) {
        long minutos = Duration.between(entrada, salida).toMinutes();
        if (minutos <= 0) {
            return tarifa.getValorFraccion();
        }

        long horasCompletas = minutos / 60;
        long minutosRestantes = minutos % 60;

        BigDecimal cobroHoras = tarifa.getValorHora().multiply(BigDecimal.valueOf(horasCompletas));
        BigDecimal cobroFraccion = BigDecimal.ZERO;

        if (minutosRestantes > 0) {
            long fracciones = (long) Math.ceil(minutosRestantes / 15.0);
            cobroFraccion = tarifa.getValorFraccion().multiply(BigDecimal.valueOf(fracciones));
            if (cobroFraccion.compareTo(tarifa.getValorHora()) > 0) {
                cobroFraccion = tarifa.getValorHora();
            }
        }

        BigDecimal total = cobroHoras.add(cobroFraccion);
        // Si el total supera la tarifa plena del día, se cobra máximo el valor del día
        return total.min(tarifa.getValorDia());
    }

    public List<TicketResponse> listarActivos() {
        return ticketRepo.findByEstadoOrderByHoraEntradaDesc("ACTIVO")
                .stream()
                .map(TicketResponse::from)
                .toList();
    }

    public List<TicketResponse> listarHistorialSalidas() {
        return ticketRepo.findByEstadoOrderByHoraSalidaDesc("PAGADO")
                .stream()
                .map(TicketResponse::from)
                .toList();
    }

    public TarifaResponse consultarTarifa(String tipoVehiculo) {
        String tipo = tipoVehiculo.trim().toUpperCase();
        Tarifa tarifa = tarifaRepo.findByTipoVehiculoAndActivoTrue(tipo)
                .orElseThrow(() -> new IllegalArgumentException("No existe tarifa activa para: " + tipo));
        return new TarifaResponse(
                tarifa.getTipoVehiculo(),
                tarifa.getValorHora(),
                tarifa.getValorFraccion(),
                tarifa.getValorDia()
        );
    }

    @Transactional
    public Reserva crearReserva(ReservaRequest request) {
        String tipo = request.tipoVehiculo().trim().toUpperCase();
        DisponibilidadResponse disp = consultarDisponibilidad(tipo);
        if (disp.cuposDisponibles() <= 0) {
            throw new IllegalStateException("No hay cupos disponibles para reservar en este momento para " + tipo);
        }

        Reserva reserva = new Reserva();
        reserva.setPlaca(request.placa().trim().toUpperCase());
        reserva.setTipoVehiculo(tipo);
        reserva.setClienteTelefono(request.clienteTelefono().trim());
        reserva.setFechaHoraInicio(OffsetDateTime.now(ZONA_COLOMBIA));
        reserva.setEstado("CONFIRMADA");

        return reservaRepo.save(reserva);
    }
}
