import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'
import { tienePin } from './sesion'

/**
 * Estado de bloqueo de la app. Vive solo en memoria a propósito: al cerrar la app se
 * pierde, y por lo tanto al volver a abrirla se pide la clave otra vez. También
 * vuelve a bloquear cuando la app pasa más de dos minutos en segundo plano — el caso
 * real es dejar el teléfono en la mesa y que alguien lo levante.
 */

const MS_TOLERANCIA = 2 * 60 * 1000

type Api = {
  cargando: boolean
  protegida: boolean
  desbloqueada: boolean
  desbloquear: () => void
  revisarPin: () => void
}

const Ctx = createContext<Api | null>(null)

export function BloqueoProvider({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true)
  const [protegida, setProtegida] = useState(false)
  const [desbloqueada, setDesbloqueada] = useState(false)

  useEffect(() => {
    tienePin()
      .then((t) => {
        setProtegida(t)
        setDesbloqueada(!t)
      })
      .catch(() => setDesbloqueada(true))
      .finally(() => setCargando(false))
  }, [])

  useEffect(() => {
    let salioEn: number | null = null

    const sub = AppState.addEventListener('change', (estado) => {
      // Solo 'background' marca la salida. iOS pasa por 'inactive' TAMBIÉN al volver al
      // primer plano, así que incluirlo aquí sobrescribiría la hora de salida con la de
      // regreso y el rebloqueo por inactividad no ocurriría nunca.
      if (estado === 'background') {
        if (salioEn === null) salioEn = Date.now()
        return
      }
      if (estado === 'active' && salioEn !== null) {
        const fuera = Date.now() - salioEn
        salioEn = null
        if (protegida && fuera > MS_TOLERANCIA) setDesbloqueada(false)
      }
    })

    return () => sub.remove()
  }, [protegida])

  const api = useMemo<Api>(
    () => ({
      cargando,
      protegida,
      desbloqueada,
      desbloquear: () => setDesbloqueada(true),
      revisarPin: () => {
        tienePin()
          .then((t) => {
            setProtegida(t)
            if (!t) setDesbloqueada(true)
          })
          .catch(() => {})
      },
    }),
    [cargando, protegida, desbloqueada]
  )

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useBloqueo(): Api {
  const v = useContext(Ctx)
  if (!v) throw new Error('useBloqueo fuera de BloqueoProvider')
  return v
}
