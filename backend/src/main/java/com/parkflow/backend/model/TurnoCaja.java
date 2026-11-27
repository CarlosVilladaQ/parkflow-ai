package com.parkflow.backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "turnos_caja")
public class TurnoCaja {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(name = "fecha_apertura", nullable = false)
    private OffsetDateTime fechaApertura;

    @Column(name = "fecha_cierre")
    private OffsetDateTime fechaCierre;

    @Column(name = "base_inicial", nullable = false, precision = 12, scale = 2)
    private BigDecimal baseInicial;

    @Column(name = "total_recaudado_sistema", precision = 12, scale = 2)
    private BigDecimal totalRecaudadoSistema;

    @Column(name = "efectivo_declarado", precision = 12, scale = 2)
    private BigDecimal efectivoDeclarado;

    @Column(name = "diferencia", precision = 12, scale = 2)
    private BigDecimal diferencia;

    @Column(name = "observaciones", length = 500)
    private String observaciones;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    private EstadoTurno estado = EstadoTurno.ABIERTO;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

    public OffsetDateTime getFechaApertura() { return fechaApertura; }
    public void setFechaApertura(OffsetDateTime fechaApertura) { this.fechaApertura = fechaApertura; }

    public OffsetDateTime getFechaCierre() { return fechaCierre; }
    public void setFechaCierre(OffsetDateTime fechaCierre) { this.fechaCierre = fechaCierre; }

    public BigDecimal getBaseInicial() { return baseInicial; }
    public void setBaseInicial(BigDecimal baseInicial) { this.baseInicial = baseInicial; }

    public BigDecimal getTotalRecaudadoSistema() { return totalRecaudadoSistema; }
    public void setTotalRecaudadoSistema(BigDecimal totalRecaudadoSistema) { this.totalRecaudadoSistema = totalRecaudadoSistema; }

    public BigDecimal getEfectivoDeclarado() { return efectivoDeclarado; }
    public void setEfectivoDeclarado(BigDecimal efectivoDeclarado) { this.efectivoDeclarado = efectivoDeclarado; }

    public BigDecimal getDiferencia() { return diferencia; }
    public void setDiferencia(BigDecimal diferencia) { this.diferencia = diferencia; }

    public String getObservaciones() { return observaciones; }
    public void setObservaciones(String observaciones) { this.observaciones = observaciones; }

    public EstadoTurno getEstado() { return estado; }
    public void setEstado(EstadoTurno estado) { this.estado = estado; }
}
