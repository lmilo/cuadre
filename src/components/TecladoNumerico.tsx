import { Ionicons } from '@expo/vector-icons'
import { Pressable, Text, View } from 'react-native'
import { radius, space } from '../constants/tokens'
import { useTema } from '../lib/tema'

/**
 * Teclado propio en lugar del numérico del sistema: teclas de 74dp que no se pueden
 * errar, sin autocorrector ni sugerencias encima, y el mismo aspecto en todos los
 * teléfonos.
 */

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'borrar'] as const

export function Puntos({ largo, de = 4 }: { largo: number; de?: number }) {
  const { c } = useTema()
  const punto = 18
  return (
    <View style={{ flexDirection: 'row', gap: space[4], justifyContent: 'center' }}>
      {Array.from({ length: de }).map((_, i) => (
        <View
          key={i}
          style={{
            width: punto,
            height: punto,
            borderRadius: radius.pill,
            borderWidth: 2,
            borderColor: i < largo ? c.primario : c.borde,
            backgroundColor: i < largo ? c.primario : 'transparent',
          }}
        />
      ))}
    </View>
  )
}

export function TecladoNumerico({ onTecla, onBorrar }: { onTecla: (d: string) => void; onBorrar: () => void }) {
  const { c, t, tq } = useTema()
  const ancho = 84

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: space[3],
        maxWidth: 300,
        alignSelf: 'center',
      }}
    >
      {TECLAS.map((tecla, i) => {
        if (tecla === '') return <View key={i} style={{ width: ancho, height: tq.boton }} />

        const esBorrar = tecla === 'borrar'
        return (
          <Pressable
            key={i}
            onPress={() => (esBorrar ? onBorrar() : onTecla(tecla))}
            accessibilityRole="button"
            accessibilityLabel={esBorrar ? 'Borrar un número' : `Número ${tecla}`}
            style={({ pressed }) => ({
              width: ancho,
              minHeight: tq.boton,
              borderRadius: radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? c.primarioSuave : esBorrar ? 'transparent' : c.tarjeta,
              borderWidth: esBorrar ? 0 : 1,
              borderColor: c.borde,
            })}
          >
            {esBorrar ? (
              <Ionicons name="backspace-outline" size={30} color={c.texto2} />
            ) : (
              <Text style={[t.plataL, { color: c.texto }]}>{tecla}</Text>
            )}
          </Pressable>
        )
      })}
    </View>
  )
}
