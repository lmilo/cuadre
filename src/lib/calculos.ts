import { AUXILIO_TRANSPORTE_2026, PORCENTAJE_PENSION, PORCENTAJE_SALUD, UMBRAL_AUXILIO_TRANSPORTE } from '../constants/leyColombia'
import type { Abono, DeudaBase, EgresoFijo, IngresoExtra, IngresoFijo } from './store'

export type NetoSalario = {
  bruto: number
  salud: number
  pension: number
  auxilioTransporte: number
  neto: number
}

/**
 * Bruto -> neto de ley: 4% salud + 4% pensión se cobran siempre; el auxilio de
 * transporte solo si el bruto no pasa el umbral de 2 SMMLV — son dos reglas
 * independientes, no una el requisito de la otra.
 */
export function netoSalario(bruto: number): NetoSalario {
  const salud = Math.round(bruto * PORCENTAJE_SALUD)
  const pension = Math.round(bruto * PORCENTAJE_PENSION)
  const auxilioTransporte = bruto <= UMBRAL_AUXILIO_TRANSPORTE ? AUXILIO_TRANSPORTE_2026 : 0
  return { bruto, salud, pension, auxilioTransporte, neto: bruto - salud - pension + auxilioTransporte }
}

function montoIngresoFijo(i: IngresoFijo): number {
  return i.esSalario ? netoSalario(i.monto).neto : i.monto
}

export function totalIngresosFijos(ingresos: IngresoFijo[]): number {
  return ingresos.reduce((acc, i) => acc + montoIngresoFijo(i), 0)
}

/**
 * Sin `diaPago` se asume disponible desde el día 1 (el comportamiento de antes).
 * Con `diaPago`, no cuenta como "ya recibido" hasta que el día de hoy lo alcance —
 * un salario que paga el 30 no es plata en el bolsillo el día 5, aunque sea fijo y
 * seguro que va a llegar.
 */
export function yaLlegoEsteMes(ingreso: IngresoFijo, diaDeHoy: number): boolean {
  return ingreso.diaPago === undefined || diaDeHoy >= ingreso.diaPago
}

export function totalIngresosFijosHastaHoy(ingresos: IngresoFijo[], diaDeHoy: number): number {
  return ingresos.filter((i) => yaLlegoEsteMes(i, diaDeHoy)).reduce((acc, i) => acc + montoIngresoFijo(i), 0)
}

/** Lo que un egreso fijo pesa al mes: quincenal ocurre dos veces, mensual una sola. */
function montoMensual(e: EgresoFijo): number {
  return e.frecuencia === 'quincenal' ? e.monto * 2 : e.monto
}

export function totalEgresosFijos(egresos: EgresoFijo[]): number {
  return egresos.reduce((acc, e) => acc + montoMensual(e), 0)
}

/**
 * `recurrente` es lo que cae en CADA quincena (los quincenales, tal cual se anotaron).
 * `unaVez` es lo mensual: cae una sola vez, y en cuál quincena calzarlo lo decide
 * quien usa la app — no hay día de pago que lo determine.
 */
export function totalPorQuincena(egresos: EgresoFijo[]): { recurrente: number; unaVez: number } {
  return egresos.reduce(
    (acc, e) =>
      e.frecuencia === 'quincenal' ? { ...acc, recurrente: acc.recurrente + e.monto } : { ...acc, unaVez: acc.unaVez + e.monto },
    { recurrente: 0, unaVez: 0 }
  )
}

export function totalPorCategoria(egresos: EgresoFijo[]): Record<string, number> {
  const totales: Record<string, number> = {}
  for (const e of egresos) {
    const id = e.categoriaId ?? 'otro'
    totales[id] = (totales[id] ?? 0) + montoMensual(e)
  }
  return totales
}

export function totalIngresosExtraDelMes(ingresos: IngresoExtra[], mesIso: string): number {
  return ingresos.filter((i) => i.fecha.startsWith(mesIso)).reduce((acc, i) => acc + i.monto, 0)
}

export function balanceMes(
  ingresosFijos: IngresoFijo[],
  egresosFijos: EgresoFijo[],
  ingresosExtra: IngresoExtra[],
  mesIso: string
): number {
  return (
    totalIngresosFijos(ingresosFijos) +
    totalIngresosExtraDelMes(ingresosExtra, mesIso) -
    totalEgresosFijos(egresosFijos)
  )
}

/** Para el mes en curso: no cuenta un ingreso fijo cuyo día de pago todavía no llega. */
export function balanceMesHastaHoy(
  ingresosFijos: IngresoFijo[],
  egresosFijos: EgresoFijo[],
  ingresosExtra: IngresoExtra[],
  mesIso: string,
  diaDeHoy: number
): number {
  return (
    totalIngresosFijosHastaHoy(ingresosFijos, diaDeHoy) +
    totalIngresosExtraDelMes(ingresosExtra, mesIso) -
    totalEgresosFijos(egresosFijos)
  )
}

export function totalDeuda(deudas: DeudaBase[]): number {
  return deudas.reduce((acc, d) => acc + d.saldoActual, 0)
}

/**
 * Aplica un abono a una deuda. El saldo nunca queda negativo: un abono mayor al saldo
 * simplemente la salda en 0, no la convierte en "a favor" (eso sería otro tipo de dato).
 * El `abono` ya viene con `id` puesto por quien llama (el generador único vive en el store).
 */
export function conAbono<T extends DeudaBase>(deuda: T, abono: Abono): T {
  return {
    ...deuda,
    saldoActual: Math.max(0, deuda.saldoActual - abono.monto),
    abonos: [abono, ...deuda.abonos],
  }
}
