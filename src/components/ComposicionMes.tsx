import { Text, View } from 'react-native'
import { radius, space } from '../constants/tokens'
import { formatoCOP } from '../lib/formato'
import { useTema } from '../lib/tema'

/**
 * Ingresos vs. egresos del mes, dos barras horizontales comparadas a la misma
 * escala. Reemplaza un intento anterior de "tendencia de 6 meses": con solo datos
 * fijos actuales (sin historial real por mes), esa tendencia salía como 6 barras
 * idénticas — no decía nada. Esto sí es cierto desde el primer día de uso.
 */
export function ComposicionMes({ ingresos, egresos }: { ingresos: number; egresos: number }) {
  const { c, t } = useTema()
  const maximo = Math.max(1, ingresos, egresos)

  return (
    <View style={{ gap: space[4] }}>
      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space[1] }}>
          <Text style={[t.apoyo, { color: c.texto2 }]}>Ingresos</Text>
          <Text style={[t.apoyoMed, { color: c.positivo }]}>{formatoCOP(ingresos)}</Text>
        </View>
        <View style={{ height: 10, borderRadius: radius.pill, backgroundColor: c.borde, overflow: 'hidden' }}>
          <View
            style={{
              height: '100%',
              width: `${Math.max(2, (ingresos / maximo) * 100)}%`,
              backgroundColor: c.positivo,
              borderRadius: radius.pill,
            }}
          />
        </View>
      </View>

      <View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space[1] }}>
          <Text style={[t.apoyo, { color: c.texto2 }]}>Egresos</Text>
          <Text style={[t.apoyoMed, { color: c.negativo }]}>{formatoCOP(egresos)}</Text>
        </View>
        <View style={{ height: 10, borderRadius: radius.pill, backgroundColor: c.borde, overflow: 'hidden' }}>
          <View
            style={{
              height: '100%',
              width: `${Math.max(2, (egresos / maximo) * 100)}%`,
              backgroundColor: c.negativo,
              borderRadius: radius.pill,
            }}
          />
        </View>
      </View>
    </View>
  )
}
