# ParkFlow AI — Reglas de Arquitectura y Desarrollo

## Contexto del Proyecto
Sistema de gestión de parqueaderos con control de cupos, tarifas dinámicas y un agente conversacional para consultas y reservas.

## Stack Tecnológico
- **Backend:** Java 21, SpringBoot 3.x, Spring Data JPA, PostgreSQL.
- **Frontend:** Angular (Standalone Components).
- **Agente IA:** Python 3.11+, FastAPI, Function Calling / Tools.

## Reglas Estrictas de Ingeniería (Guardrails)
1. **Lógica de Cobros y Cupos:** Todo cálculo de tarifas y validación de disponibilidad se ejecuta exclusivamente en el Backend (Java). El agente de IA NUNCA calcula precios ni inventa disponibilidad.
2. **Arquitectura Backend:** Usar patrón Controlador -> Servicio -> Repositorio. Usar siempre DTOs (Records de Java), nunca exponer entidades JPA directamente.
3. **Pruebas Obligatorias:** Toda lógica en `TarifaService` o `ReservaService` debe tener pruebas unitarias en JUnit 5 cubriendo casos borde.
4. **Zona Horaria:** Usar estrictamente `America/Bogota` para todos los registros de entrada, salida y reservas.
5. **Seguridad y Turnos:** Toda operación de entrada, salida, anulación o reversión de cobro debe validar el usuario autenticado (JWT) y asociarse al `TurnoCaja` activo del operario. Un operario NUNCA puede consultar totales globales ni turnos de otros usuarios.
6. **Integridad de Datos (No borrado físico):** Ningún ticket cobrado o anulado se elimina de PostgreSQL. Toda corrección de placa, anulación o reversión de cobro debe quedar registrada en `auditoria_tickets` con usuario, fecha/hora (`America/Bogota`) y motivo.
7. **Consistencia en el Agente IA:** Mantener intactos los endpoints públicos/internos que consume el servicio `ai-agent/` (disponibilidad, tarifas y reservas) para no romper el asistente virtual.