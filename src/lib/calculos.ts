import { AUXILIO_TRANSPORTE_2026, PORCENTAJE_PENSION, PORCENTAJE_SALUD, UMBRAL_AUXILIO_TRANSPORTE } from '../constants/leyColombia'
import { fechaISO } from './fecha'
import type { Abono, DeudaBase, EgresoExtra, EgresoFijo, IngresoExtra, IngresoFijo } from './store'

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
 * Mismo principio que `yaLlegoEsteMes`, del lado de los egresos: sin `diaPago` se
 * asume gastado desde el día 1 (el comportamiento de siempre). Con `diaPago`, es
 * solo informativo hasta que el día de hoy lo alcance.
 */
export function yaSalioEsteMes(egreso: EgresoFijo, diaDeHoy: number): boolean {
  return egreso.diaPago === undefined || diaDeHoy >= egreso.diaPago
}

export function totalEgresosFijosHastaHoy(egresos: EgresoFijo[], diaDeHoy: number): number {
  return egresos.filter((e) => yaSalioEsteMes(e, diaDeHoy)).reduce((acc, e) => acc + montoMensual(e), 0)
}

/**
 * `primera`/`segunda` son lo que cae en cada quincena: los quincenales aportan su
 * `monto` completo a las dos (ocurren en ambas); los mensuales con `primeraQuincena`
 * reparten `primeraQuincena` / `monto - primeraQuincena`. `sinRepartir` es lo mensual
 * sin repartir explícito: cae una sola vez y en cuál quincena calzarlo lo decide quien
 * usa la app, no hay nada que lo determine solo.
 */
export function totalPorQuincena(egresos: EgresoFijo[]): { primera: number; segunda: number; sinRepartir: number } {
  return egresos.reduce(
    (acc, e) => {
      if (e.frecuencia === 'quincenal') return { ...acc, primera: acc.primera + e.monto, segunda: acc.segunda + e.monto }
      if (e.primeraQuincena !== undefined)
        return {
          ...acc,
          primera: acc.primera + e.primeraQuincena,
          segunda: acc.segunda + (e.monto - e.primeraQuincena),
        }
      return { ...acc, sinRepartir: acc.sinRepartir + e.monto }
    },
    { primera: 0, segunda: 0, sinRepartir: 0 }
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

/** Gemelo de `totalIngresosExtraDelMes`: abonos y pagos de cuota que salieron este mes. */
export function totalEgresosExtraDelMes(egresos: EgresoExtra[], mesIso: string): number {
  return egresos.filter((e) => e.fecha.startsWith(mesIso)).reduce((acc, e) => acc + e.monto, 0)
}

export function balanceMes(
  ingresosFijos: IngresoFijo[],
  egresosFijos: EgresoFijo[],
  ingresosExtra: IngresoExtra[],
  egresosExtra: EgresoExtra[],
  mesIso: string
): number {
  return (
    totalIngresosFijos(ingresosFijos) +
    totalIngresosExtraDelMes(ingresosExtra, mesIso) -
    totalEgresosFijos(egresosFijos) -
    totalEgresosExtraDelMes(egresosExtra, mesIso)
  )
}

/**
 * Para el mes en curso: no cuenta un ingreso fijo cuyo día de pago todavía no llega,
 * ni un egreso fijo cuyo día de pago tampoco — mismo principio de los dos lados.
 */
export function balanceMesHastaHoy(
  ingresosFijos: IngresoFijo[],
  egresosFijos: EgresoFijo[],
  ingresosExtra: IngresoExtra[],
  egresosExtra: EgresoExtra[],
  mesIso: string,
  diaDeHoy: number
): number {
  return (
    totalIngresosFijosHastaHoy(ingresosFijos, diaDeHoy) +
    totalIngresosExtraDelMes(ingresosExtra, mesIso) -
    totalEgresosFijosHastaHoy(egresosFijos, diaDeHoy) -
    totalEgresosExtraDelMes(egresosExtra, mesIso)
  )
}

function diasEnMes(anio: number, mesIndice0: number): number {
  return new Date(anio, mesIndice0 + 1, 0).getDate()
}

/**
 * Avanza una fecha ISO exactamente un mes calendario, para la siguiente cuota tras
 * pagar la actual. Si el mes destino no tiene ese día (ej. 31 de un mes a uno de
 * 30), usa su último día. A propósito NO recalcula desde "hoy": la fecha real de
 * la deuda puede estar adelantada o atrasada respecto a hoy, y recalcular desde
 * hoy perdería esa diferencia (una cuota en mora dejaría de verse en mora).
 */
export function unMesDespues(fechaIso: string): string {
  const [anio, mes, dia] = fechaIso.split('-').map(Number)
  const diaDestino = Math.min(dia, diasEnMes(anio, mes)) // mes es 1-indexado en el ISO -> mes+1 en JS Date es "el mes siguiente"
  return fechaISO(new Date(anio, mes, diaDestino))
}

/** Una fecha de vencimiento ya pasada y sin saldar es mora: venció y no se ha pagado. */
export function estaEnMora(fechaVencimiento: string | undefined, hoyIso: string): boolean {
  return fechaVencimiento !== undefined && fechaVencimiento < hoyIso
}

/** No se puede abonar más de lo que falta, ni un monto negativo. */
export function montoAbonoValido(monto: number, saldoActual: number): number {
  return Math.max(0, Math.min(monto, saldoActual))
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
