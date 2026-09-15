/**
 * Contenido del CSV mensual. Pura y sin nada de Expo/React Native a propósito, para
 * poder probarla con `tsx` sin teléfono — ver `scripts/casos.mts`. La plomería que
 * escribe el archivo y lo comparte vive en `exportar.ts`.
 */
import { categoriaPorId } from '../constants/categorias'
import { netoSalario } from './calculos'
import type { Estado } from './store'

function filaCsv(campos: (string | number)[]): string {
  return campos.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',') + '\n'
}

export function generarCsvMes(estado: Estado, mesIso: string): string {
  let csv = filaCsv(['CUADRE · RESUMEN', mesIso])

  csv += '\n' + filaCsv(['INGRESOS FIJOS']) + filaCsv(['Nombre', 'Bruto', 'Neto (con ley)'])
  for (const i of estado.ingresosFijos)
    csv += filaCsv([i.nombre, i.monto, i.esSalario ? netoSalario(i.monto).neto : ''])

  csv += '\n' + filaCsv(['EGRESOS FIJOS']) + filaCsv(['Nombre', 'Categoría', 'Frecuencia', 'Monto'])
  for (const e of estado.egresosFijos)
    csv += filaCsv([e.nombre, categoriaPorId(e.categoriaId).nombre, e.frecuencia, e.monto])

  csv += '\n' + filaCsv(['INGRESOS EXTRA DEL MES']) + filaCsv(['Fecha', 'Nota', 'Monto'])
  for (const i of estado.ingresosExtra.filter((i) => i.fecha.startsWith(mesIso)))
    csv += filaCsv([i.fecha, i.nota, i.monto])

  csv += '\n' + filaCsv(['GASTOS VARIABLES DEL MES (abonos, cuotas)']) + filaCsv(['Fecha', 'Nota', 'Monto'])
  for (const e of estado.egresosExtra.filter((e) => e.fecha.startsWith(mesIso)))
    csv += filaCsv([e.fecha, e.nota, e.monto])

  csv +=
    '\n' +
    filaCsv(['DEUDAS A ENTIDADES']) +
    filaCsv(['Entidad', 'Saldo inicial', 'Saldo actual', 'Cuota', 'Valor cuota', 'Vencimiento'])
  for (const d of estado.deudasEntidad)
    csv += filaCsv([
      d.entidad,
      d.saldoInicial,
      d.saldoActual,
      d.plan ? `${d.plan.cuotaActual}/${d.plan.numeroCuotas}` : '',
      d.plan ? d.plan.valorCuota : '',
      d.fechaVencimiento ?? '',
    ])

  csv +=
    '\n' + filaCsv(['DEUDAS A PERSONAS']) + filaCsv(['Persona', 'Dirección', 'Saldo inicial', 'Saldo actual', 'Vencimiento'])
  for (const d of estado.deudasPersona)
    csv += filaCsv([d.persona, d.direccion, d.saldoInicial, d.saldoActual, d.fechaVencimiento ?? ''])

  return csv
}
