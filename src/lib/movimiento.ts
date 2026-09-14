import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/**
 * En React Native no hay `prefers-reduced-motion`: el equivalente es la preferencia de
 * accesibilidad del sistema, que se consulta con AccessibilityInfo y hay que escuchar
 * porque el usuario puede cambiarla con la app abierta.
 */
export function useReduceMotion(): boolean {
  const [reducido, setReducido] = useState(false)

  useEffect(() => {
    let vivo = true

    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (vivo) setReducido(v)
      })
      .catch(() => {})

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setReducido(v))

    return () => {
      vivo = false
      sub.remove()
    }
  }, [])

  return reducido
}
