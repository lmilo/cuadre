/**
 * Verificación de la lógica pura, sin Expo ni Jest — igual que en `recargo`.
 * Corre con `npm run verificar`.
 */
import {
  balanceMes,
  balanceMesHastaHoy,
  conAbono,
  netoSalario,
  totalDeuda,
  totalEgresosFijos,
  totalIngresosExtraDelMes,
  totalIngresosFijos,
  totalIngresosFijosHastaHoy,
  totalPorCategoria,
  totalPorQuincena,
  yaLlegoEsteMes,
} from '../src/lib/calculos'
import { generarCsvMes } from '../src/lib/csv'
import { conPuntos } from '../src/lib/formato'
import type { DeudaEntidad, EgresoFijo, Estado, IngresoExtra, IngresoFijo } from '../src/lib/store'

let ok = 0
let fallos = 0

function esperar(nombre: string, real: unknown, esperado: unknown) {
  const pass = JSON.stringify(real) === JSON.stringify(esperado)
  if (pass) {
    ok++
    console.log(`  ok    ${nombre}: ${JSON.stringify(real)}`)
  } else {
    fallos++
    console.log(`  FALLA ${nombre}: obtuvo ${JSON.stringify(real)}, esperaba ${JSON.stringify(esperado)}`)
  }
}

console.log('=== ley colombiana 2026: neto de un salario')
const netoBajoUmbral = netoSalario(1_750_905) // exactamente 1 SMMLV, bajo el umbral de 2 SMMLV
esperar('bajo el umbral: sí lleva auxilio de transporte', netoBajoUmbral.auxilioTransporte, 249_095)
esperar('salud = 4% del bruto', netoBajoUmbral.salud, 70_036)
esperar('pensión = 4% del bruto', netoBajoUmbral.pension, 70_036)
esperar('neto = bruto - descuentos + auxilio', netoBajoUmbral.neto, 1_750_905 - 70_036 - 70_036 + 249_095)

const netoSobreUmbral = netoSalario(4_000_000) // más de 2 SMMLV
esperar('sobre el umbral: sin auxilio de transporte', netoSobreUmbral.auxilioTransporte, 0)
esperar('los descuentos igual se cobran sobre el umbral', netoSobreUmbral.salud, 160_000)
esperar('neto sobre el umbral', netoSobreUmbral.neto, 4_000_000 - 160_000 - 160_000)

console.log('\n=== totales de ingresos y egresos fijos')
const ingresosFijos: IngresoFijo[] = [
  { id: 'if1', nombre: 'Salario', monto: 3_000_000 },
  { id: 'if2', nombre: 'Arriendo que cobro', monto: 500_000 },
]
const egresosFijos: EgresoFijo[] = [
  { id: 'ef1', nombre: 'Arriendo', monto: 1_200_000, frecuencia: 'mensual', categoriaId: 'vivienda' },
  { id: 'ef2', nombre: 'Servicios', monto: 300_000, frecuencia: 'mensual', categoriaId: 'servicios' },
]
esperar('totalIngresosFijos (sin salario formal, suma directa)', totalIngresosFijos(ingresosFijos), 3_500_000)
esperar('totalEgresosFijos (todo mensual)', totalEgresosFijos(egresosFijos), 1_500_000)

const ingresosConSalario: IngresoFijo[] = [
  { id: 'is1', nombre: 'Salario', monto: 1_750_905, esSalario: true },
  { id: 'is2', nombre: 'Arriendo que cobro', monto: 500_000 },
]
esperar(
  'totalIngresosFijos usa el NETO del ítem marcado como salario',
  totalIngresosFijos(ingresosConSalario),
  netoSalario(1_750_905).neto + 500_000
)

console.log('\n=== ingreso fijo que todavía no llega este mes')
const salarioDia30: IngresoFijo = { id: 'sp1', nombre: 'Salario', monto: 3_000_000, diaPago: 30 }
const arriendoSinDia: IngresoFijo = { id: 'sp2', nombre: 'Arriendo que cobro', monto: 500_000 }
esperar('sin diaPago, cuenta como ya llegado cualquier día', yaLlegoEsteMes(arriendoSinDia, 5), true)
esperar('con diaPago 30, el día 5 todavía no ha llegado', yaLlegoEsteMes(salarioDia30, 5), false)
esperar('con diaPago 30, el día 30 ya llegó', yaLlegoEsteMes(salarioDia30, 30), true)
esperar(
  'totalIngresosFijosHastaHoy excluye lo que no ha llegado',
  totalIngresosFijosHastaHoy([salarioDia30, arriendoSinDia], 5),
  500_000
)
esperar(
  'balanceMesHastaHoy no cuenta el salario pendiente, balanceMes sí',
  balanceMes([salarioDia30, arriendoSinDia], [], [], '2026-09') -
    balanceMesHastaHoy([salarioDia30, arriendoSinDia], [], [], '2026-09', 5),
  3_000_000
)

console.log('\n=== egresos con frecuencia mensual/quincenal')
const egresosMixtos: EgresoFijo[] = [
  { id: 'm1', nombre: 'Arriendo', monto: 900_000, frecuencia: 'mensual', categoriaId: 'vivienda' },
  { id: 'm2', nombre: 'Gimnasio', monto: 50_000, frecuencia: 'quincenal', categoriaId: 'salud' },
  { id: 'm3', nombre: 'Pasajes', monto: 40_000, frecuencia: 'quincenal', categoriaId: 'transporte' },
]
esperar('un quincenal cuenta doble en el total mensual', totalEgresosFijos(egresosMixtos), 900_000 + 50_000 * 2 + 40_000 * 2)
esperar('totalPorQuincena: recurrente = suma de los quincenales', totalPorQuincena(egresosMixtos).recurrente, 90_000)
esperar('totalPorQuincena: unaVez = suma de los mensuales', totalPorQuincena(egresosMixtos).unaVez, 900_000)
esperar('totalPorCategoria agrupa por categoriaId', totalPorCategoria(egresosMixtos), {
  vivienda: 900_000,
  salud: 100_000,
  transporte: 80_000,
})

console.log('\n=== ingresos extra filtrados por mes')
const ingresosExtra: IngresoExtra[] = [
  { id: 'ie1', fecha: '2026-09-05', monto: 200_000, nota: 'venta' },
  { id: 'ie2', fecha: '2026-09-20', monto: 100_000, nota: 'freelance' },
  { id: 'ie3', fecha: '2026-08-15', monto: 900_000, nota: 'mes pasado' },
]
esperar('totalIngresosExtraDelMes(2026-09)', totalIngresosExtraDelMes(ingresosExtra, '2026-09'), 300_000)
esperar('totalIngresosExtraDelMes(2026-08)', totalIngresosExtraDelMes(ingresosExtra, '2026-08'), 900_000)

console.log('\n=== balance del mes')
esperar(
  'balanceMes(2026-09) = fijos + extra del mes - egresos',
  balanceMes(ingresosFijos, egresosFijos, ingresosExtra, '2026-09'),
  3_500_000 + 300_000 - 1_500_000
)

console.log('\n=== deudas y abonos')
const deuda: DeudaEntidad = { id: 'de1', entidad: 'Banco X', saldoInicial: 1_000_000, saldoActual: 1_000_000, abonos: [] }
const conUnAbono = conAbono(deuda, { id: 'ab1', fecha: '2026-09-10', monto: 300_000 })
esperar('saldoActual tras un abono', conUnAbono.saldoActual, 700_000)
esperar('el abono queda registrado', conUnAbono.abonos.length, 1)

const abonoMayorAlSaldo = conAbono(conUnAbono, { id: 'ab2', fecha: '2026-09-15', monto: 5_000_000 })
esperar('un abono mayor al saldo lo deja en 0, no en negativo', abonoMayorAlSaldo.saldoActual, 0)

esperar('totalDeuda suma saldoActual', totalDeuda([deuda, { ...deuda, id: 'de2', saldoActual: 250_000 }]), 1_250_000)

console.log('\n=== formato de miles')
esperar('conPuntos(3000000)', conPuntos(3_000_000), '3.000.000')
esperar('conPuntos(-15000)', conPuntos(-15_000), '-15.000')
esperar('conPuntos(0)', conPuntos(0), '0')

console.log('\n=== CSV del mes (sanidad de contenido, no de formato exacto)')
const estado: Estado = {
  configurado: true,
  perfil: { nombre: 'Prueba' },
  ingresosFijos: ingresosConSalario,
  egresosFijos,
  ingresosExtra,
  deudasEntidad: [deuda],
  deudasPersona: [],
  respaldos: {},
  ajustes: { avisarVencimientos: true },
  metasCategoria: {},
}
const csv = generarCsvMes(estado, '2026-09')
esperar('incluye el ingreso fijo', csv.includes('Salario'), true)
esperar('incluye el neto del salario', csv.includes(String(netoSalario(1_750_905).neto)), true)
esperar('incluye el nombre legible de la categoría, no el id', csv.includes('Vivienda'), true)
esperar('incluye la entidad de la deuda', csv.includes('Banco X'), true)
esperar('excluye el ingreso extra de otro mes', csv.includes('mes pasado'), false)

console.log(`\n${'='.repeat(60)}`)
console.log(`RESULTADO: ${ok} ok, ${fallos} fallas`)
process.exit(fallos > 0 ? 1 : 0)
