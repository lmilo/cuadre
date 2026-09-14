/**
 * Avisos locales de vencimiento de deudas.
 *
 * En Expo Go sobre Android, `expo-notifications` LANZA UN ERROR AL IMPORTARSE (el
 * soporte de push remoto se quitó de Expo Go desde el SDK 53, y arrastra también el
 * require). Las locales sí funcionan, pero solo si el módulo llega a cargar. Por eso
 * se carga de forma PEREZOSA y detrás de un try/catch: sin esto, un import de nivel
 * superior tumba toda la app en Expo Go. En un development build sí funciona normal.
 */

import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { Platform } from 'react-native'

const CANAL = 'cuadre-vencimientos'

export const EN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient
export const AVISOS_DISPONIBLES = !(EN_EXPO_GO && Platform.OS === 'android')

type Modulo = typeof import('expo-notifications')

/** undefined = no se ha intentado · null = no disponible */
let modulo: Modulo | null | undefined

/** Persistidos para poder cancelarlos tras reiniciar la app. Clave: `deuda:<id>`. */
const CLAVE_PROGRAMADOS = 'cuadre:avisos'
let programados: Record<string, string> = {}
let cargado = false

async function leerProgramados(): Promise<Record<string, string>> {
  if (cargado) return programados
  try {
    const raw = await AsyncStorage.getItem(CLAVE_PROGRAMADOS)
    programados = raw ? JSON.parse(raw) : {}
  } catch {
    programados = {}
  }
  cargado = true
  return programados
}

async function guardarProgramados(): Promise<void> {
  try {
    await AsyncStorage.setItem(CLAVE_PROGRAMADOS, JSON.stringify(programados))
  } catch {
    // Si no se puede persistir, el peor caso es un aviso duplicado: no vale tumbar nada.
  }
}

function cargar(): Modulo | null {
  if (modulo !== undefined) return modulo
  if (!AVISOS_DISPONIBLES) {
    modulo = null
    return null
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- perezoso a propósito, ver comentario del archivo.
    modulo = require('expo-notifications') as Modulo
  } catch {
    modulo = null
  }
  return modulo
}

export async function prepararAvisos(): Promise<boolean> {
  const N = cargar()
  if (!N) return false

  try {
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync(CANAL, {
        name: 'Vencimientos de deudas',
        importance: N.AndroidImportance.HIGH,
      })
    }

    const actual = await N.getPermissionsAsync()
    if (actual.granted) return true

    const pedido = await N.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    })
    return pedido.granted
  } catch {
    return false
  }
}

export async function cancelarAviso(clave: string): Promise<void> {
  const N = cargar()
  if (!N) return
  const mapa = await leerProgramados()
  const id = mapa[clave]
  if (!id) return
  try {
    await N.cancelScheduledNotificationAsync(id)
  } catch {
    // Puede que el sistema ya lo haya descartado.
  }
  delete programados[clave]
  await guardarProgramados()
}

/**
 * Programa (o cancela, si ya no aplica) el recordatorio de una deuda. Se llama de
 * nuevo cada vez que la deuda o el ajuste cambian: siempre cancela lo anterior antes
 * de decidir si programa algo nuevo, así una fecha editada o borrada no deja avisos
 * huérfanos.
 */
export async function sincronizarRecordatorioDeuda(
  idDeuda: string,
  titulo: string,
  fechaVencimientoISO: string | undefined,
  avisarVencimientos: boolean,
  diasAntes = 3
): Promise<void> {
  const clave = `deuda:${idDeuda}`
  await cancelarAviso(clave)

  const N = cargar()
  if (!N || !fechaVencimientoISO || !avisarVencimientos) return

  const disparo = new Date(`${fechaVencimientoISO}T09:00:00`)
  disparo.setDate(disparo.getDate() - diasAntes)
  if (disparo.getTime() <= Date.now()) return // ya pasó o falta menos que la antelación: no tiene caso avisar tarde

  try {
    const id = await N.scheduleNotificationAsync({
      content: {
        title: 'Vence pronto',
        body: `${titulo} vence el ${fechaVencimientoISO}.`,
        ...(Platform.OS === 'android' ? { channelId: CANAL } : {}),
      },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: disparo },
    })
    programados[clave] = id
    await guardarProgramados()
  } catch {
    // Sin permiso o sin soporte: la app funciona igual, solo sin aviso.
  }
}

/** Reconcilia el recordatorio de cada deuda de la lista contra el ajuste actual. */
export async function sincronizarTodasLasDeudas(
  deudas: { id: string; titulo: string; fechaVencimiento?: string }[],
  avisarVencimientos: boolean
): Promise<void> {
  for (const d of deudas) {
    await sincronizarRecordatorioDeuda(d.id, d.titulo, d.fechaVencimiento, avisarVencimientos)
  }
}

export async function cancelarTodos(): Promise<void> {
  const N = cargar()
  if (N) {
    try {
      await N.cancelAllScheduledNotificationsAsync()
    } catch {
      // Nada que hacer si el módulo no responde.
    }
  }
  programados = {}
  cargado = true
  await guardarProgramados()
}

// ============================================================================
// Diagnóstico — los avisos fallan en silencio a propósito, así que la UI necesita
// poder decir si de verdad están programados.
// ============================================================================

export type EstadoAvisos = {
  modulo: boolean
  permiso: 'concedido' | 'negado' | 'sin preguntar' | 'desconocido'
  puedePreguntar: boolean
  programados: number
  entorno: string
}

export async function estadoAvisos(): Promise<EstadoAvisos> {
  const N = cargar()
  const entorno = String(Constants.executionEnvironment ?? 'desconocido')

  if (!N) {
    return { modulo: false, permiso: 'desconocido', puedePreguntar: false, programados: 0, entorno }
  }

  try {
    const p = await N.getPermissionsAsync()
    const lista = await N.getAllScheduledNotificationsAsync()
    const permiso: EstadoAvisos['permiso'] = p.granted
      ? 'concedido'
      : p.status === 'undetermined'
        ? 'sin preguntar'
        : 'negado'
    return { modulo: true, permiso, puedePreguntar: p.canAskAgain, programados: lista.length, entorno }
  } catch {
    return { modulo: true, permiso: 'desconocido', puedePreguntar: false, programados: 0, entorno }
  }
}

export async function avisoDePrueba(segundos = 5): Promise<{ ok: boolean; motivo?: string }> {
  const N = cargar()
  if (!N) return { ok: false, motivo: 'El módulo de avisos no está disponible en esta versión de la app.' }

  const listo = await prepararAvisos()
  if (!listo) {
    return {
      ok: false,
      motivo: 'El teléfono no dio permiso para mostrar avisos. Hay que activarlo en los ajustes.',
    }
  }

  try {
    await N.scheduleNotificationAsync({
      content: {
        title: 'Los avisos funcionan',
        body: 'Si ves esto, Cuadre ya te puede avisar cuando una deuda esté por vencer.',
        ...(Platform.OS === 'android' ? { channelId: CANAL } : {}),
      },
      trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: segundos },
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, motivo: e instanceof Error ? e.message : 'No se pudo programar el aviso.' }
  }
}
