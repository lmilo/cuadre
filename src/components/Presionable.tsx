import { ReactNode } from 'react'
import { Pressable, ViewStyle } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { motion } from '../constants/tokens'
import { useReduceMotion } from '../lib/movimiento'

/**
 * Envoltura de presión con retorno animado. El apretón es casi instantáneo (el dedo ya
 * está ahí); el soltado se anima un poco más con una curva ease-out, que es lo que
 * evita que el botón se sienta barato al levantar el dedo. Solo se anima `transform`
 * (hilo de UI); con movimiento reducido no se deforma nada.
 */

const CURVA = Easing.bezier(0.23, 1, 0.32, 1)

type Props = {
  children: ReactNode
  onPress: () => void
  style?: ViewStyle | ViewStyle[]
  accessibilityLabel?: string
  seleccionado?: boolean
  disabled?: boolean
  escalaBase?: number
}

export function Presionable({
  children,
  onPress,
  style,
  accessibilityLabel,
  seleccionado,
  disabled,
  escalaBase = 1,
}: Props) {
  const reducido = useReduceMotion()
  const escala = useSharedValue(escalaBase)

  const animado = useAnimatedStyle(() => ({
    transform: [{ scale: escala.value }],
  }))

  function apretar() {
    if (reducido) return
    // eslint-disable-next-line react-hooks/immutability -- SharedValue de Reanimated: asignar `.value` es la API correcta.
    escala.value = withTiming(motion.presion, { duration: motion.rapido, easing: CURVA })
  }

  function soltar() {
    if (reducido) return
    // eslint-disable-next-line react-hooks/immutability -- ver nota en `apretar`.
    escala.value = withTiming(escalaBase, { duration: 180, easing: CURVA })
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={apretar}
      onPressOut={soltar}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{
        disabled: Boolean(disabled),
        ...(seleccionado === undefined ? {} : { selected: seleccionado }),
      }}
    >
      <Animated.View style={[style, animado]}>{children}</Animated.View>
    </Pressable>
  )
}
