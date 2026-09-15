import { useEffect, useState } from 'react'

export type Mensaje = { tipo: 'error' | 'exito'; texto: string } | null

/**
 * Mensaje de error/éxito para un formulario inline. El de éxito se borra solo
 * (el form ya se cerró, no hay nada más que confirmar); el de error se queda
 * hasta que el usuario corrija algo y vuelva a intentar — apurarlo a que
 * desaparezca solo escondería justo lo que hay que corregir.
 */
export function useMensaje(duracionExitoMs = 2500) {
  const [mensaje, setMensaje] = useState<Mensaje>(null)

  useEffect(() => {
    if (mensaje?.tipo !== 'exito') return
    const id = setTimeout(() => setMensaje(null), duracionExitoMs)
    return () => clearTimeout(id)
  }, [mensaje, duracionExitoMs])

  return {
    mensaje,
    error: (texto: string) => setMensaje({ tipo: 'error', texto }),
    exito: (texto: string) => setMensaje({ tipo: 'exito', texto }),
    limpiar: () => setMensaje(null),
  }
}
