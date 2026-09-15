import { useRouter } from 'expo-router'
import { useMemo } from 'react'
import { Text, View } from 'react-native'
import { ComposicionMes } from '../../components/ComposicionMes'
import { Pantalla, Tarjeta } from '../../components/ui'
import { space } from '../../constants/tokens'
import {
  balanceMes,
  balanceMesHastaHoy,
  totalDeuda,
  totalEgresosExtraDelMes,
  totalEgresosFijos,
  totalIngresosExtraDelMes,
  totalIngresosFijosHastaHoy,
  totalPorQuincena,
} from '../../lib/calculos'
import { mesISO } from '../../lib/fecha'
import { formatoCOP } from '../../lib/formato'
import { useEstado } from '../../lib/store'
import { useTema } from '../../lib/tema'

export default function Resumen() {
  const {
    ingresosFijos,
    egresosFijos,
    ingresosExtra,
    egresosExtra,
    deudasEntidad,
    deudasPersona,
    respaldos,
  } = useEstado()
  const { c, t } = useTema()
  const router = useRouter()

  const diaDeHoy = new Date().getDate()
  const mesActual = mesISO(new Date())

  const balanceDelMes = balanceMesHastaHoy(ingresosFijos, egresosFijos, ingresosExtra, egresosExtra, mesActual, diaDeHoy)
  const balanceProyectado = balanceMes(ingresosFijos, egresosFijos, ingresosExtra, egresosExtra, mesActual)
  const hayIngresoPendiente = balanceProyectado !== balanceDelMes

  const ingresosDelMes = totalIngresosFijosHastaHoy(ingresosFijos, diaDeHoy) + totalIngresosExtraDelMes(ingresosExtra, mesActual)
  const egresosDelMes = totalEgresosFijos(egresosFijos) + totalEgresosExtraDelMes(egresosExtra, mesActual)

  const yoDeboAPersonas = totalDeuda(deudasPersona.filter((d) => d.direccion === 'yo-debo'))
  const meDebenPersonas = totalDeuda(deudasPersona.filter((d) => d.direccion === 'me-deben'))
  const totalDebo = totalDeuda(deudasEntidad) + yoDeboAPersonas

  const mesAnterior = mesISO(new Date(new Date().setMonth(new Date().getMonth() - 1)))
  const debeRespaldar = ingresosFijos.length > 0 && !respaldos[mesAnterior]

  const quincena = useMemo(() => totalPorQuincena(egresosFijos), [egresosFijos])

  return (
    <Pantalla titulo="Resumen">
      <Tarjeta>
        <Text style={t.etiqueta}>Este mes</Text>
        <Text style={[t.plataXL, { color: balanceDelMes >= 0 ? c.positivo : c.negativo, marginTop: 4 }]}>
          {balanceDelMes >= 0 ? '+' : ''}
          {formatoCOP(balanceDelMes)}
        </Text>
        {hayIngresoPendiente && (
          <Text style={[t.apoyo, { color: c.texto3, marginTop: 4 }]}>
            Con lo que falta por pagarte: {formatoCOP(balanceProyectado)}
          </Text>
        )}

        <View style={{ marginTop: space[6] }}>
          <ComposicionMes ingresos={ingresosDelMes} egresos={egresosDelMes} />
        </View>
      </Tarjeta>

      <View style={{ flexDirection: 'row', gap: space[4], marginTop: space[5] }}>
        <View style={{ flex: 1 }}>
          <Tarjeta onPress={() => router.push('/(tabs)/deudas')}>
            <Text style={t.etiqueta}>Debo</Text>
            <Text style={[t.plataM, { color: c.negativo, marginTop: 4 }]}>{formatoCOP(totalDebo)}</Text>
          </Tarjeta>
        </View>
        <View style={{ flex: 1 }}>
          <Tarjeta onPress={() => router.push('/(tabs)/deudas')}>
            <Text style={t.etiqueta}>Me deben</Text>
            <Text style={[t.plataM, { color: c.positivo, marginTop: 4 }]}>{formatoCOP(meDebenPersonas)}</Text>
          </Tarjeta>
        </View>
      </View>

      {(quincena.primera > 0 || quincena.segunda > 0 || quincena.sinRepartir > 0) && (
        <Tarjeta onPress={() => router.push('/(tabs)/movimientos')} style={{ marginTop: space[5] }}>
          <Text style={t.etiqueta}>Cada quincena</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space[3] }}>
            <View>
              <Text style={[t.apoyo, { color: c.texto2 }]}>Primera quincena</Text>
              <Text style={[t.plataM, { color: c.texto, marginTop: 2 }]}>{formatoCOP(quincena.primera)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[t.apoyo, { color: c.texto2 }]}>Segunda quincena</Text>
              <Text style={[t.plataM, { color: c.texto, marginTop: 2 }]}>{formatoCOP(quincena.segunda)}</Text>
            </View>
          </View>
          {quincena.sinRepartir > 0 && (
            <Text style={[t.apoyo, { color: c.texto3, marginTop: space[3] }]}>
              Sin repartir: {formatoCOP(quincena.sinRepartir)} — decides tú en cuál quincena cae.
            </Text>
          )}
        </Tarjeta>
      )}

      {debeRespaldar && (
        <Tarjeta onPress={() => router.push('/exportar')} style={{ marginTop: space[5] }}>
          <Text style={[t.cuerpoMed, { color: c.texto }]}>El mes pasado no lo has respaldado.</Text>
          <Text style={[t.apoyo, { color: c.texto2, marginTop: 2 }]}>Toca para exportarlo.</Text>
        </Tarjeta>
      )}
    </Pantalla>
  )
}
