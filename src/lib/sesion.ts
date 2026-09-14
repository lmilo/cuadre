import * as SecureStore from 'expo-secure-store'

/**
 * Clave de acceso local, guardada con expo-secure-store (Keystore/Keychain del
 * sistema). No se hashea a propósito: un PIN de 4 dígitos son 10.000 combinaciones,
 * cualquier hash sin costo computacional se revierte al instante — lo que protege
 * el dato es el almacenamiento cifrado del sistema, no una capa casera encima.
 *
 * Sin backend no existe recuperar el PIN: olvidarlo obliga a "Reiniciar todo". Hay
 * que decirlo en la app al momento de crearlo.
 */

const CLAVE_PIN = 'cuadre.pin'

export async function tienePin(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(CLAVE_PIN)) !== null
  } catch {
    return false
  }
}

/** Devuelve false en vez de lanzar: quien llama tiene que poder avisarle al usuario. */
export async function guardarPin(pin: string): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(CLAVE_PIN, pin)
    return true
  } catch {
    return false
  }
}

export async function quitarPin(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(CLAVE_PIN)
  } catch {
    // Si no existía, no hay nada que quitar.
  }
}

export async function verificarPin(pin: string): Promise<boolean> {
  try {
    const guardado = await SecureStore.getItemAsync(CLAVE_PIN)
    return guardado !== null && guardado === pin
  } catch {
    return false
  }
}
