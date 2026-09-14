/**
 * Escritura y entrega de los respaldos. Usa la API nueva de expo-file-system
 * (clases `File`/`Paths`): `FileSystem.writeAsStringAsync` quedó deprecada en SDK 57 y
 * lanza en tiempo de ejecución.
 *
 * Solo la plomería vive aquí: el contenido del CSV está en `csv.ts`, que no importa
 * nada de Expo y por eso sí se puede verificar sin teléfono.
 */

import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { generarCsvMes } from './csv'
import type { Estado } from './store'

export type ResultadoExportacion = { uri: string; nombreArchivo: string; compartido: boolean }

async function escribirYCompartir(
  nombreArchivo: string,
  contenido: string,
  mimeType: string,
  dialogTitle: string
): Promise<ResultadoExportacion> {
  const archivo = new File(Paths.document, nombreArchivo)
  if (archivo.exists) archivo.delete()
  archivo.create()
  archivo.write(contenido, { encoding: 'utf8' })

  let compartido = false
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(archivo.uri, { mimeType, dialogTitle })
    compartido = true
  }
  return { uri: archivo.uri, nombreArchivo, compartido }
}

export async function exportarCsvMes(estado: Estado, mesIso: string): Promise<ResultadoExportacion> {
  return escribirYCompartir(`cuadre-${mesIso}.csv`, generarCsvMes(estado, mesIso), 'text/csv', `Cuadre de ${mesIso}`)
}

/** El respaldo real: todo el estado, sin nube que lo respalde por su cuenta. */
export async function exportarBackupJson(estado: Estado): Promise<ResultadoExportacion> {
  const fecha = new Date().toISOString().slice(0, 10)
  return escribirYCompartir(
    `cuadre-respaldo-${fecha}.json`,
    JSON.stringify(estado, null, 2),
    'application/json',
    'Respaldo completo de Cuadre'
  )
}
