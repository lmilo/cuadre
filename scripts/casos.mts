/**
 * Verificación de la lógica pura, sin Expo ni Jest — igual que en `recargo`.
 * Corre con `npm run verificar`.
 */
import {
  balanceMes,
  balanceMesHastaHoy,
  conAbono,
  estaEnMora,
  montoAbonoValido,
  netoSalario,
  totalDeuda,
  totalEgresosExtraDelMes,
  totalEgresosFijos,
  totalEgresosFijosHastaHoy,
  totalIngresosExtraDelMes,
  totalIngresosFijos,
  totalIngresosFijosHastaHoy,
  totalPorCategoria,
  totalPorQuincena,
  unMesDespues,
  yaLlegoEsteMes,
  yaSalioEsteMes,
} from '../src/lib/calculos'
import { generarCsvMes } from '../src/lib/csv'
import { conPuntos } from '../src/lib/formato'
import type { DeudaEntidad, EgresoExtra, EgresoFijo, Estado, IngresoExtra, IngresoFijo } from '../src/lib/store'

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
  balanceMes([salarioDia30, arriendoSinDia], [], [], [], '2026-09') -
    balanceMesHastaHoy([salarioDia30, arriendoSinDia], [], [], [], '2026-09', 5),
  3_000_000
)

console.log('\n=== egresos con frecuencia mensual/quincenal')
const egresosMixtos: EgresoFijo[] = [
  { id: 'm1', nombre: 'Arriendo', monto: 900_000, frecuencia: 'mensual', categoriaId: 'vivienda' },
  { id: 'm2', nombre: 'Gimnasio', monto: 50_000, frecuencia: 'quincenal', categoriaId: 'salud' },
  { id: 'm3', nombre: 'Pasajes', monto: 40_000, frecuencia: 'quincenal', categoriaId: 'transporte' },
]
esperar('un quincenal cuenta doble en el total mensual', totalEgresosFijos(egresosMixtos), 900_000 + 50_000 * 2 + 40_000 * 2)
esperar('totalPorCategoria agrupa por categoriaId', totalPorCategoria(egresosMixtos), {
  vivienda: 900_000,
  salud: 100_000,
  transporte: 80_000,
})

console.log('\n=== egreso fijo que todavía no sale este mes')
const arriendoDia28: EgresoFijo = { id: 'ep1', nombre: 'Arriendo', monto: 900_000, frecuencia: 'mensual', diaPago: 28 }
const serviciosSinDia: EgresoFijo = { id: 'ep2', nombre: 'Servicios', monto: 200_000, frecuencia: 'mensual' }
esperar('sin diaPago, cuenta como ya salido cualquier día', yaSalioEsteMes(serviciosSinDia, 5), true)
esperar('con diaPago 28, el día 5 todavía no ha salido', yaSalioEsteMes(arriendoDia28, 5), false)
esperar('con diaPago 28, el día 28 ya salió', yaSalioEsteMes(arriendoDia28, 28), true)
esperar(
  'totalEgresosFijosHastaHoy excluye lo que no ha salido',
  totalEgresosFijosHastaHoy([arriendoDia28, serviciosSinDia], 5),
  200_000
)
esperar(
  'balanceMesHastaHoy no resta el egreso fijo pendiente, balanceMes sí',
  balanceMesHastaHoy([], [arriendoDia28, serviciosSinDia], [], [], '2026-09', 5) -
    balanceMes([], [arriendoDia28, serviciosSinDia], [], [], '2026-09'),
  900_000
)

console.log('\n=== reparto de un egreso mensual entre quincenas')
const egresosConReparto: EgresoFijo[] = [
  { id: 'r1', nombre: 'Arriendo', monto: 900_000, frecuencia: 'mensual' }, // sin repartir
  { id: 'r2', nombre: 'Tarjeta', monto: 500_000, frecuencia: 'mensual', primeraQuincena: 200_000 },
  { id: 'r3', nombre: 'Gimnasio', monto: 50_000, frecuencia: 'quincenal' },
]
const quincenaConReparto = totalPorQuincena(egresosConReparto)
esperar('primera quincena: 200.000 de la tarjeta + 50.000 del quincenal', quincenaConReparto.primera, 250_000)
esperar('segunda quincena: 300.000 de la tarjeta + 50.000 del quincenal', quincenaConReparto.segunda, 350_000)
esperar('el arriendo sin repartir queda aparte', quincenaConReparto.sinRepartir, 900_000)

console.log('\n=== ingresos extra filtrados por mes')
const ingresosExtra: IngresoExtra[] = [
  { id: 'ie1', fecha: '2026-09-05', monto: 200_000, nota: 'venta' },
  { id: 'ie2', fecha: '2026-09-20', monto: 100_000, nota: 'freelance' },
  { id: 'ie3', fecha: '2026-08-15', monto: 900_000, nota: 'mes pasado' },
]
esperar('totalIngresosExtraDelMes(2026-09)', totalIngresosExtraDelMes(ingresosExtra, '2026-09'), 300_000)
esperar('totalIngresosExtraDelMes(2026-08)', totalIngresosExtraDelMes(ingresosExtra, '2026-08'), 900_000)

console.log('\n=== egresos extra (abonos y pagos de cuota) filtrados por mes')
const egresosExtra: EgresoExtra[] = [
  { id: 'ee1', fecha: '2026-09-08', monto: 150_000, nota: 'Cuota 3/12 de Banco X' },
  { id: 'ee2', fecha: '2026-08-08', monto: 150_000, nota: 'Cuota 2/12 de Banco X' },
]
esperar('totalEgresosExtraDelMes(2026-09)', totalEgresosExtraDelMes(egresosExtra, '2026-09'), 150_000)

console.log('\n=== balance del mes')
esperar(
  'balanceMes(2026-09) = fijos + extra del mes - egresos fijos - egresos extra del mes',
  balanceMes(ingresosFijos, egresosFijos, ingresosExtra, egresosExtra, '2026-09'),
  3_500_000 + 300_000 - 1_500_000 - 150_000
)

console.log('\n=== tope de abono (no pagar más del saldo)')
esperar('un abono normal pasa igual', montoAbonoValido(300_000, 1_000_000), 300_000)
esperar('un abono mayor al saldo se recorta al saldo', montoAbonoValido(5_000_000, 700_000), 700_000)
esperar('un abono negativo no resta', montoAbonoValido(-100, 700_000), 0)

console.log('\n=== avanzar un mes tras pagar una cuota')
esperar('un mes normal avanza igual', unMesDespues('2026-09-05'), '2026-10-05')
esperar('diciembre -> enero cruza de año', unMesDespues('2026-12-20'), '2027-01-20')
esperar('día 31 en un mes de 30 usa el último día', unMesDespues('2026-01-31'), '2026-02-28')

console.log('\n=== mora: una fecha de vencimiento ya pasada y sin saldar')
esperar('una fecha futura no está en mora', estaEnMora('2026-09-20', '2026-09-14'), false)
esperar('la fecha de hoy todavía no está en mora (vence hoy, no antes)', estaEnMora('2026-09-14', '2026-09-14'), false)
esperar('una fecha ya pasada sí está en mora', estaEnMora('2026-09-02', '2026-09-14'), true)
esperar('sin fecha de vencimiento, nunca está en mora', estaEnMora(undefined, '2026-09-14'), false)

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
  egresosExtra,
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
