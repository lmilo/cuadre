import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import { useColorScheme } from 'react-native'
import { dark, light, Paleta, Tipografia, Toque, toque, type } from '../constants/tokens'

/**
 * Preferencia de tema (claro/oscuro/sistema), sin Context a propósito: `useTema` se
 * llama desde RootLayout y desde un eventual ErrorBoundary, ambos por encima de
 * cualquier provider, así que un Context obligaría a envolver el árbol desde afuera
 * del propio layout. Un store de módulo funciona en los dos sitios.
 */

export type PreferenciaTema = 'sistema' | 'claro' | 'oscuro'

const CLAVE_TEMA = 'cuadre:tema'

let preferencia: PreferenciaTema = 'sistema'
let tocado = false
const oyentes = new Set<() => void>()

function leer(): PreferenciaTema {
  return preferencia
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}

function cambiar(p: PreferenciaTema) {
  preferencia = p
  for (const oyente of oyentes) oyente()
}

export async function cargarTemaGuardado(): Promise<void> {
  try {
    const valor = await AsyncStorage.getItem(CLAVE_TEMA)
    if (tocado) return
    if (valor === 'claro' || valor === 'oscuro' || valor === 'sistema') cambiar(valor)
  } catch {
    // Sin nada guardado se sigue con 'sistema'.
  }
}

cargarTemaGuardado()

export async function ponerPreferenciaTema(p: PreferenciaTema): Promise<void> {
  tocado = true
  cambiar(p)
  try {
    await AsyncStorage.setItem(CLAVE_TEMA, p)
  } catch {
    // El cambio ya se aplicó en memoria; que no se persista no debe romper la pantalla.
  }
}

export function usePreferenciaTema(): PreferenciaTema {
  return useSyncExternalStore(suscribir, leer, leer)
}

export type Tema = {
  c: Paleta
  t: Tipografia
  tq: Toque
  esOscuro: boolean
}

export function useTema(): Tema {
  const delSistema = useColorScheme() === 'dark'
  const pref = usePreferenciaTema()
  const esOscuro = pref === 'sistema' ? delSistema : pref === 'oscuro'

  return { c: esOscuro ? dark : light, t: type, tq: toque, esOscuro }
}
