package com.parkflow.backend.repository;

import com.parkflow.backend.model.EstadoTurno;
import com.parkflow.backend.model.TurnoCaja;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface TurnoCajaRepository extends JpaRepository<TurnoCaja, Long>, JpaSpecificationExecutor<TurnoCaja> {
    Optional<TurnoCaja> findByUsuarioIdAndEstado(Long usuarioId, EstadoTurno estado);
}

