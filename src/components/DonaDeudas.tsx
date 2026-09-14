import { Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { space } from '../constants/tokens'
import { formatoCOP } from '../lib/formato'
import { useTema } from '../lib/tema'
import { Tarjeta } from './ui'

const RADIO = 42
const GROSOR = 16
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

/**
 * Composición de la deuda total: entidades y personas comparten la lectura roja
 * (son "en contra"), en dos tonos para distinguirlas; "me deben" usa el verde de
 * siempre. Nada de colores nuevos fuera del semántico ya establecido.
 */
export function DonaDeudas({
  entidades,
  yoDeboPersonas,
  meDebenPersonas,
}: {
  entidades: number
  yoDeboPersonas: number
  meDebenPersonas: number
}) {
  const { c, t } = useTema()
  const total = entidades + yoDeboPersonas + meDebenPersonas
  if (total <= 0) return null

  const segmentos = [
    { valor: entidades, color: c.negativo, etiqueta: 'A entidades' },
    { valor: yoDeboPersonas, color: c.negativoFill, etiqueta: 'A personas' },
    { valor: meDebenPersonas, color: c.positivo, etiqueta: 'Me deben' },
  ].filter((s) => s.valor > 0)

  let acumulado = 0

  return (
    <Tarjeta style={{ marginBottom: space[5] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[5] }}>
        <Svg width={110} height={110} viewBox="0 0 110 110">
          <Circle cx={55} cy={55} r={RADIO} stroke={c.borde} strokeWidth={GROSOR} fill="none" />
          {segmentos.map((s) => {
            const largo = (s.valor / total) * CIRCUNFERENCIA
            const dashoffset = -acumulado
            acumulado += largo
            return (
              <Circle
                key={s.etiqueta}
                cx={55}
                cy={55}
                r={RADIO}
                stroke={s.color}
                strokeWidth={GROSOR}
                strokeDasharray={`${largo} ${CIRCUNFERENCIA - largo}`}
                strokeDashoffset={dashoffset}
                fill="none"
                rotation={-90}
                origin="55, 55"
              />
            )
          })}
        </Svg>
        <View style={{ flex: 1, gap: space[2] }}>
          {segmentos.map((s) => (
            <View key={s.etiqueta} style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color }} />
              <Text style={[t.apoyo, { color: c.texto2, flex: 1 }]}>{s.etiqueta}</Text>
              <Text style={[t.apoyoMed, { color: c.texto }]}>{formatoCOP(s.valor)}</Text>
            </View>
          ))}
        </View>
      </View>
    </Tarjeta>
  )
}
