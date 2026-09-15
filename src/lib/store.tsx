import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { conAbono, montoAbonoValido, unMesDespues } from './calculos'

const CLAVE = 'cuadre:v1'

export type Perfil = { nombre: string }

/**
 * Recurrente cada mes: salario, arriendo que cobras, mesada fija, etc. Si
 * `esSalario` está activo, `monto` es el BRUTO y el neto (auxilio de transporte,
 * descuentos de salud/pensión) se calcula con `netoSalario` — no se guarda aparte
 * para no desincronizarse si cambian las cifras de ley de un año a otro.
 */
export type IngresoFijo = {
  id: string
  nombre: string
  monto: number
  esSalario?: boolean
  /** Día del mes (1-31) en que de verdad cae. Sin esto, se asume disponible desde el día 1. */
  diaPago?: number
}

/** `frecuencia` dice si `monto` ocurre una vez al mes o en cada quincena (dos veces). */
export type EgresoFijo = {
  id: string
  nombre: string
  monto: number
  frecuencia: 'mensual' | 'quincenal'
  categoriaId?: string
  /** Solo aplica a 'mensual'. Sin esto, se asume gastado desde el día 1 (igual que antes). */
  diaPago?: number
  /**
   * Solo aplica a 'mensual'. Cuánto de `monto` se aparta en la primera quincena; el
   * resto (`monto - primeraQuincena`) es la segunda. Sin esto, no está repartido.
   */
  primeraQuincena?: number
}

/** Esporádico: se va anotando a medida que llega, no se repite solo. */
export type IngresoExtra = { id: string; fecha: string; monto: number; nota: string }

/** El gemelo de `IngresoExtra` para plata que sale una sola vez (abonos, pagos de cuota). */
export type EgresoExtra = { id: string; fecha: string; monto: number; nota: string }

export type Abono = { id: string; fecha: string; monto: number }

/**
 * Plan de cuotas de una deuda a entidad. `valorCuota` se escribe a mano, no se
 * calcula como `saldoInicial / numeroCuotas`: el banco no siempre divide parejo
 * (cuota inicial distinta, redondeos). La fecha de la próxima cuota vive en
 * `DeudaBase.fechaVencimiento` (una fecha real, no un día del mes): un día suelto
 * no distingue "la primera cuota es hasta el mes que viene" de "hoy toca" ni deja
 * ver que una cuota vencida hace rato ya está en mora — una fecha concreta sí.
 * Tras pagar, se avanza con `unMesDespues`, no se recalcula desde hoy.
 */
export type PlanCuotas = {
  numeroCuotas: number
  valorCuota: number
  /** 1-indexado: "vas en la cuota 5 de 12". */
  cuotaActual: number
}

export type DeudaBase = {
  id: string
  saldoInicial: number
  saldoActual: number
  /** ISO opcional. Si está y `ajustes.avisarVencimientos` también, dispara un recordatorio. */
  fechaVencimiento?: string
  abonos: Abono[]
}

/** `plan` es opcional por compatibilidad con deudas creadas antes de este campo. */
export type DeudaEntidad = DeudaBase & { entidad: string; plan?: PlanCuotas }
export type DeudaPersona = DeudaBase & { persona: string; direccion: 'yo-debo' | 'me-deben' }

export type Ajustes = { avisarVencimientos: boolean }

export type Estado = {
  configurado: boolean
  perfil: Perfil
  ingresosFijos: IngresoFijo[]
  egresosFijos: EgresoFijo[]
  ingresosExtra: IngresoExtra[]
  egresosExtra: EgresoExtra[]
  deudasEntidad: DeudaEntidad[]
  deudasPersona: DeudaPersona[]
  /** Mes (YYYY-MM) -> fecha ISO en que se exportó. Sin nube, la exportación ES el respaldo. */
  respaldos: Record<string, string>
  ajustes: Ajustes
  /** categoriaId -> tope mensual. Sin entrada = sin meta puesta para esa categoría. */
  metasCategoria: Record<string, number>
}

const PERFIL_VACIO: Perfil = { nombre: '' }

const INICIAL: Estado = {
  configurado: false,
  perfil: PERFIL_VACIO,
  ingresosFijos: [],
  egresosFijos: [],
  ingresosExtra: [],
  egresosExtra: [],
  deudasEntidad: [],
  deudasPersona: [],
  respaldos: {},
  ajustes: { avisarVencimientos: true },
  metasCategoria: {},
}

/**
 * Funde lo guardado con los valores por defecto. Un `{ ...INICIAL, ...guardado }` a
 * secas solo cubre el primer nivel: si una versión nueva agrega una clave dentro de
 * `perfil` o `ajustes`, el objeto guardado la pisa entera. Los mapas de datos del
 * usuario (`respaldos`) no se funden con los defaults: son del usuario, no hay nada
 * "por defecto" que mezclarles.
 */
export function conValoresPorDefecto(guardado: Partial<Estado>): Estado {
  return {
    ...INICIAL,
    ...guardado,
    perfil: { ...PERFIL_VACIO, ...guardado.perfil },
    ajustes: { ...INICIAL.ajustes, ...guardado.ajustes },
    // `frecuencia` se agregó después: datos guardados antes de eso no la traen.
    egresosFijos: (guardado.egresosFijos ?? INICIAL.egresosFijos).map((e) => ({
      ...e,
      frecuencia: e.frecuencia ?? 'mensual',
    })),
  }
}

const Ctx = createContext<Api | null>(null)

let secuencia = 0
function nuevoId(prefijo: string): string {
  secuencia += 1
  return `${prefijo}-${Date.now().toString(36)}-${secuencia.toString(36)}`
}

type Api = Estado & {
  cargando: boolean
  /** true = el storage no se pudo leer. Ver `confirmarEmpezarDeCero`. */
  lecturaFallo: boolean
  /** El usuario ya vio el aviso y decide seguir de cero: solo entonces se vuelve a guardar. */
  confirmarEmpezarDeCero: () => void
  configurar: (perfil: Perfil, ingresoFijoInicial?: Omit<IngresoFijo, 'id'>) => void

  guardarPerfil: (perfil: Perfil) => void

  agregarIngresoFijo: (i: Omit<IngresoFijo, 'id'>) => string
  editarIngresoFijo: (id: string, cambios: Partial<Omit<IngresoFijo, 'id'>>) => void
  borrarIngresoFijo: (id: string) => void

  agregarEgresoFijo: (e: Omit<EgresoFijo, 'id'>) => string
  editarEgresoFijo: (id: string, cambios: Partial<Omit<EgresoFijo, 'id'>>) => void
  borrarEgresoFijo: (id: string) => void

  agregarIngresoExtra: (i: Omit<IngresoExtra, 'id'>) => string
  editarIngresoExtra: (id: string, cambios: Partial<Omit<IngresoExtra, 'id'>>) => void
  borrarIngresoExtra: (id: string) => void

  agregarEgresoExtra: (e: Omit<EgresoExtra, 'id'>) => string
  editarEgresoExtra: (id: string, cambios: Partial<Omit<EgresoExtra, 'id'>>) => void
  borrarEgresoExtra: (id: string) => void

  agregarDeudaEntidad: (d: Omit<DeudaEntidad, 'id' | 'saldoActual' | 'abonos'>) => string
  editarDeudaEntidad: (id: string, cambios: Partial<Omit<DeudaEntidad, 'id' | 'abonos'>>) => void
  borrarDeudaEntidad: (id: string) => void
  /** Clampa a saldoActual y registra el abono como egreso en `egresosExtra`. */
  abonarDeudaEntidad: (id: string, monto: number, fechaISO: string) => void
  /**
   * Solo para deudas con `plan`: abona `monto` (por defecto `plan.valorCuota`, pero
   * ajustable — una cuota atrasada puede salir más cara por mora), sube `cuotaActual`
   * y avanza `fechaVencimiento`.
   */
  pagarCuotaDeudaEntidad: (id: string, monto: number, fechaISO: string) => void

  agregarDeudaPersona: (d: Omit<DeudaPersona, 'id' | 'saldoActual' | 'abonos'>) => string
  editarDeudaPersona: (id: string, cambios: Partial<Omit<DeudaPersona, 'id' | 'abonos'>>) => void
  borrarDeudaPersona: (id: string) => void
  /** Clampa a saldoActual y registra el abono como egreso ('yo-debo') o ingreso ('me-deben'). */
  abonarDeudaPersona: (id: string, monto: number, fechaISO: string) => void

  marcarRespaldado: (mes: string, fechaISO: string) => void
  guardarAjustes: (a: Partial<Ajustes>) => void
  guardarMetaCategoria: (categoriaId: string, monto: number) => void
  reiniciarTodo: () => void
}

export function EstadoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(INICIAL)
  const [cargando, setCargando] = useState(true)
  /**
   * Si la lectura inicial falla (storage ilegible, JSON corrupto), el estado se queda
   * en INICIAL — pero eso NO puede disparar el guardado de abajo: guardar un INICIAL
   * vacío sobre un storage que en realidad tenía datos buenos sería perderlos para
   * siempre. Mientras esto sea true, el efecto de guardado no escribe nada.
   */
  const [lecturaFallo, setLecturaFallo] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then((raw) => {
        if (raw) setEstado(conValoresPorDefecto(JSON.parse(raw)))
      })
      .catch(() => {
        setLecturaFallo(true)
      })
      .finally(() => setCargando(false))
  }, [])

  useEffect(() => {
    if (!cargando && !lecturaFallo) AsyncStorage.setItem(CLAVE, JSON.stringify(estado)).catch(() => {})
  }, [estado, cargando, lecturaFallo])

  const api = useMemo<Api>(
    () => ({
      ...estado,
      cargando,
      lecturaFallo,
      confirmarEmpezarDeCero: () => setLecturaFallo(false),

      configurar: (perfil, ingresoFijoInicial) =>
        setEstado((e) => ({
          ...e,
          configurado: true,
          perfil,
          ingresosFijos: ingresoFijoInicial
            ? [{ ...ingresoFijoInicial, id: nuevoId('if') }]
            : e.ingresosFijos,
        })),

      guardarPerfil: (perfil) => setEstado((e) => ({ ...e, perfil })),

      agregarIngresoFijo: (i) => {
        const id = nuevoId('if')
        setEstado((e) => ({ ...e, ingresosFijos: [...e.ingresosFijos, { ...i, id }] }))
        return id
      },
      editarIngresoFijo: (id, cambios) =>
        setEstado((e) => ({
          ...e,
          ingresosFijos: e.ingresosFijos.map((i) => (i.id === id ? { ...i, ...cambios } : i)),
        })),
      borrarIngresoFijo: (id) =>
        setEstado((e) => ({ ...e, ingresosFijos: e.ingresosFijos.filter((i) => i.id !== id) })),

      agregarEgresoFijo: (eg) => {
        const id = nuevoId('ef')
        setEstado((e) => ({ ...e, egresosFijos: [...e.egresosFijos, { ...eg, id }] }))
        return id
      },
      editarEgresoFijo: (id, cambios) =>
        setEstado((e) => ({
          ...e,
          egresosFijos: e.egresosFijos.map((eg) => (eg.id === id ? { ...eg, ...cambios } : eg)),
        })),
      borrarEgresoFijo: (id) =>
        setEstado((e) => ({ ...e, egresosFijos: e.egresosFijos.filter((eg) => eg.id !== id) })),

      agregarIngresoExtra: (i) => {
        const id = nuevoId('ie')
        setEstado((e) => ({ ...e, ingresosExtra: [{ ...i, id }, ...e.ingresosExtra] }))
        return id
      },
      editarIngresoExtra: (id, cambios) =>
        setEstado((e) => ({
          ...e,
          ingresosExtra: e.ingresosExtra.map((i) => (i.id === id ? { ...i, ...cambios } : i)),
        })),
      borrarIngresoExtra: (id) =>
        setEstado((e) => ({ ...e, ingresosExtra: e.ingresosExtra.filter((i) => i.id !== id) })),

      agregarEgresoExtra: (eg) => {
        const id = nuevoId('ee')
        setEstado((e) => ({ ...e, egresosExtra: [{ ...eg, id }, ...e.egresosExtra] }))
        return id
      },
      editarEgresoExtra: (id, cambios) =>
        setEstado((e) => ({
          ...e,
          egresosExtra: e.egresosExtra.map((eg) => (eg.id === id ? { ...eg, ...cambios } : eg)),
        })),
      borrarEgresoExtra: (id) =>
        setEstado((e) => ({ ...e, egresosExtra: e.egresosExtra.filter((eg) => eg.id !== id) })),

      agregarDeudaEntidad: (d) => {
        const id = nuevoId('de')
        setEstado((e) => ({
          ...e,
          deudasEntidad: [...e.deudasEntidad, { ...d, id, saldoActual: d.saldoInicial, abonos: [] }],
        }))
        return id
      },
      editarDeudaEntidad: (id, cambios) =>
        setEstado((e) => ({
          ...e,
          deudasEntidad: e.deudasEntidad.map((d) => (d.id === id ? { ...d, ...cambios } : d)),
        })),
      borrarDeudaEntidad: (id) =>
        setEstado((e) => ({ ...e, deudasEntidad: e.deudasEntidad.filter((d) => d.id !== id) })),
      abonarDeudaEntidad: (id, monto, fechaISO) =>
        setEstado((e) => {
          const deuda = e.deudasEntidad.find((d) => d.id === id)
          if (!deuda) return e
          const montoReal = montoAbonoValido(monto, deuda.saldoActual)
          if (montoReal <= 0) return e
          const abono = { id: nuevoId('ab'), fecha: fechaISO, monto: montoReal }
          return {
            ...e,
            deudasEntidad: e.deudasEntidad.map((d) => (d.id === id ? conAbono(d, abono) : d)),
            egresosExtra: [
              { id: nuevoId('ee'), fecha: fechaISO, monto: montoReal, nota: `Abono a ${deuda.entidad}` },
              ...e.egresosExtra,
            ],
          }
        }),
      pagarCuotaDeudaEntidad: (id, monto, fechaISO) =>
        setEstado((e) => {
          const deuda = e.deudasEntidad.find((d) => d.id === id)
          if (!deuda?.plan) return e
          const montoReal = montoAbonoValido(monto, deuda.saldoActual)
          if (montoReal <= 0) return e
          const abono = { id: nuevoId('ab'), fecha: fechaISO, monto: montoReal }
          const cuotaActual = Math.min(deuda.plan.numeroCuotas, deuda.plan.cuotaActual + 1)
          const proxima = unMesDespues(deuda.fechaVencimiento ?? fechaISO)
          return {
            ...e,
            deudasEntidad: e.deudasEntidad.map((d) =>
              d.id === id
                ? { ...conAbono(d, abono), plan: { ...deuda.plan!, cuotaActual }, fechaVencimiento: proxima }
                : d
            ),
            egresosExtra: [
              {
                id: nuevoId('ee'),
                fecha: fechaISO,
                monto: montoReal,
                nota: `Cuota ${deuda.plan.cuotaActual}/${deuda.plan.numeroCuotas} de ${deuda.entidad}`,
              },
              ...e.egresosExtra,
            ],
          }
        }),

      agregarDeudaPersona: (d) => {
        const id = nuevoId('dp')
        setEstado((e) => ({
          ...e,
          deudasPersona: [...e.deudasPersona, { ...d, id, saldoActual: d.saldoInicial, abonos: [] }],
        }))
        return id
      },
      editarDeudaPersona: (id, cambios) =>
        setEstado((e) => ({
          ...e,
          deudasPersona: e.deudasPersona.map((d) => (d.id === id ? { ...d, ...cambios } : d)),
        })),
      borrarDeudaPersona: (id) =>
        setEstado((e) => ({ ...e, deudasPersona: e.deudasPersona.filter((d) => d.id !== id) })),
      abonarDeudaPersona: (id, monto, fechaISO) =>
        setEstado((e) => {
          const deuda = e.deudasPersona.find((d) => d.id === id)
          if (!deuda) return e
          const montoReal = montoAbonoValido(monto, deuda.saldoActual)
          if (montoReal <= 0) return e
          const abono = { id: nuevoId('ab'), fecha: fechaISO, monto: montoReal }
          const actualizadas = e.deudasPersona.map((d) => (d.id === id ? conAbono(d, abono) : d))
          if (deuda.direccion === 'yo-debo') {
            return {
              ...e,
              deudasPersona: actualizadas,
              egresosExtra: [
                { id: nuevoId('ee'), fecha: fechaISO, monto: montoReal, nota: `Abono a ${deuda.persona}` },
                ...e.egresosExtra,
              ],
            }
          }
          return {
            ...e,
            deudasPersona: actualizadas,
            ingresosExtra: [
              { id: nuevoId('ie'), fecha: fechaISO, monto: montoReal, nota: `Abono de ${deuda.persona}` },
              ...e.ingresosExtra,
            ],
          }
        }),

      marcarRespaldado: (mes, fechaISO) =>
        setEstado((e) => ({ ...e, respaldos: { ...e.respaldos, [mes]: fechaISO } })),

      guardarAjustes: (a) => setEstado((e) => ({ ...e, ajustes: { ...e.ajustes, ...a } })),

      guardarMetaCategoria: (categoriaId, monto) =>
        setEstado((e) => ({ ...e, metasCategoria: { ...e.metasCategoria, [categoriaId]: monto } })),

      reiniciarTodo: () => setEstado({ ...INICIAL }),
    }),
    [estado, cargando, lecturaFallo]
  )

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useEstado(): Api {
  const v = useContext(Ctx)
  if (!v) throw new Error('useEstado fuera de EstadoProvider')
  return v
}
