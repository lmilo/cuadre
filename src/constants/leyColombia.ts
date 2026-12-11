/**
 * Cifras de ley para 2026. Se actualizan una vez al año (enero), a mano.
 * Fuente: Decreto 1470 de 2025
 * (auxilio de transporte) y Decreto 1469 de 2025 (salario mínimo 2026).
 */
export const SMMLV_2026 = 1_750_905
export const AUXILIO_TRANSPORTE_2026 = 249_095

/** Solo tiene derecho a auxilio de transporte quien gana hasta 2 SMMLV. */
export const UMBRAL_AUXILIO_TRANSPORTE = SMMLV_2026 * 2

/**
 * Descuento de ley sobre el bruto: 4% salud + 4% pensión. Se cobra siempre, sin
 * importar el umbral del auxilio de transporte — son dos reglas distintas.
 */
export const PORCENTAJE_SALUD = 0.04
export const PORCENTAJE_PENSION = 0.04
