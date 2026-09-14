import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Puntos, TecladoNumerico } from '../components/TecladoNumerico'
import { BotonSecundario, Tarjeta } from '../components/ui'
import { radius, space } from '../constants/tokens'
import { useBloqueo } from '../lib/bloqueo'
import { guardarPin, quitarPin, tienePin, verificarPin } from '../lib/sesion'
import { useTema } from '../lib/tema'

type Paso = 'actual' | 'nuevo' | 'repetir' | 'entrar'

export default function PantallaPin() {
  const { c, t, tq } = useTema()
  const { modo } = useLocalSearchParams<{ modo?: string }>()
  const configurando = modo === 'configurar'
  const { desbloquear, revisarPin } = useBloqueo()

  const [paso, setPaso] = useState<Paso>(configurando ? 'nuevo' : 'entrar')
  const [pin, setPin] = useState('')
  const [primero, setPrimero] = useState('')
  const [error, setError] = useState('')
  const [yaTiene, setYaTiene] = useState(false)
  /** Quitar la clave también exige escribir la actual: si no, cualquiera podría desactivarla. */
  const [intencion, setIntencion] = useState<'cambiar' | 'quitar'>('cambiar')
  /** Tras varios fallos se obliga a esperar: un PIN de 4 dígitos son 10.000 combinaciones. */
  const [fallos, setFallos] = useState(0)
  const [esperaHasta, setEsperaHasta] = useState(0)
  const [ahora, setAhora] = useState(() => Date.now())

  useEffect(() => {
    if (esperaHasta <= Date.now()) return
    const iv = setInterval(() => setAhora(Date.now()), 500)
    return () => clearInterval(iv)
  }, [esperaHasta])

  const segundosDeEspera = Math.max(0, Math.ceil((esperaHasta - ahora) / 1000))
  const bloqueado = segundosDeEspera > 0

  useEffect(() => {
    tienePin()
      .then((t) => {
        setYaTiene(t)
        if (configurando && t) setPaso('actual')
      })
      .catch(() => {})
  }, [configurando])

  function fallo(mensaje: string) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
    setError(mensaje)
    setPin('')
  }

  async function completo(valor: string) {
    setError('')

    if (paso === 'entrar') {
      if (await verificarPin(valor)) {
        setFallos(0)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        desbloquear()
        router.replace('/(tabs)/resumen')
        return
      }
      const n = fallos + 1
      setFallos(n)
      if (n % 5 === 0) {
        const espera = Math.min(60, 15 * (n / 5)) * 1000
        setEsperaHasta(Date.now() + espera)
        fallo(`Van ${n} intentos. Espera un momento antes de volver a probar.`)
      } else {
        fallo('Esa clave no es. Inténtalo otra vez.')
      }
      return
    }

    if (paso === 'actual') {
      if (!(await verificarPin(valor))) {
        fallo('Esa no es tu clave actual.')
        return
      }
      if (intencion === 'quitar') {
        await quitarPin()
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        revisarPin()
        router.back()
        return
      }
      setPin('')
      setPaso('nuevo')
      return
    }

    if (paso === 'nuevo') {
      setPrimero(valor)
      setPin('')
      setPaso('repetir')
      return
    }

    if (paso === 'repetir') {
      if (valor === primero) {
        const ok = await guardarPin(valor)
        if (!ok) {
          fallo('No pudimos guardar la clave en este teléfono. Puedes seguir usando la app sin clave.')
          setPrimero('')
          setPaso('nuevo')
          return
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        revisarPin()
        desbloquear()
        router.back()
      } else {
        fallo('Las dos claves no son iguales. Empecemos otra vez.')
        setPrimero('')
        setPaso('nuevo')
      }
    }
  }

  function teclear(d: string) {
    if (bloqueado || pin.length >= 4) return
    const nuevo = pin + d
    setPin(nuevo)
    Haptics.selectionAsync().catch(() => {})
    if (nuevo.length === 4) {
      setTimeout(() => {
        completo(nuevo).catch(() => fallo('Algo falló al revisar la clave. Inténtalo otra vez.'))
      }, 120)
    }
  }

  const titulos: Record<Paso, { t: string; s: string }> = {
    entrar: { t: 'Escribe tu clave', s: 'Los 4 números que pusiste' },
    actual: { t: 'Tu clave de ahora', s: 'Para poder cambiarla' },
    nuevo: { t: yaTiene ? 'Tu clave nueva' : 'Pon una clave', s: 'Escoge 4 números que recuerdes' },
    repetir: { t: 'Escríbela otra vez', s: 'Para estar seguros' },
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fondo }}>
      <View style={{ flex: 1, padding: space[5], justifyContent: 'center' }}>
        {configurando && (
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={12}
            style={{
              position: 'absolute',
              top: space[4],
              left: space[5],
              flexDirection: 'row',
              alignItems: 'center',
              gap: space[1],
              minHeight: tq.min,
            }}
          >
            <Ionicons name="chevron-back" size={26} color={c.primario} />
            <Text style={[t.cuerpoMed, { color: c.primario }]}>Volver</Text>
          </Pressable>
        )}

        <View style={{ alignItems: 'center', marginBottom: space[8] }}>
          <View
            style={{
              width: tq.boton,
              height: tq.boton,
              borderRadius: radius.pill,
              backgroundColor: c.primarioSuave,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: space[5],
            }}
          >
            <Ionicons name="lock-closed" size={36} color={c.primario} />
          </View>

          <Text style={[t.titulo, { color: c.texto, textAlign: 'center' }]}>{titulos[paso].t}</Text>
          <Text style={[t.cuerpo, { color: c.texto2, textAlign: 'center', marginTop: space[1] }]}>
            {titulos[paso].s}
          </Text>

          <View style={{ marginTop: space[6] }}>
            <Puntos largo={pin.length} />
          </View>

          {bloqueado && (
            <Text style={[t.apoyoMed, { color: c.negativo, textAlign: 'center', marginTop: space[4] }]}>
              Espera {segundosDeEspera} segundo{segundosDeEspera === 1 ? '' : 's'}.
            </Text>
          )}

          {error !== '' && !bloqueado && (
            <Text style={[t.apoyoMed, { color: c.negativo, textAlign: 'center', marginTop: space[4] }]}>{error}</Text>
          )}
        </View>

        <View style={{ opacity: bloqueado ? 0.4 : 1 }} pointerEvents={bloqueado ? 'none' : 'auto'}>
          <TecladoNumerico onTecla={teclear} onBorrar={() => setPin((p) => p.slice(0, -1))} />
        </View>

        {paso === 'nuevo' && !yaTiene && (
          <Tarjeta color={c.negativoSuave} style={{ marginTop: space[7] }}>
            <View style={{ flexDirection: 'row', gap: space[3] }}>
              <Ionicons name="warning" size={24} color={c.negativo} />
              <Text style={[t.apoyo, { color: c.texto, flex: 1 }]}>
                Guarda bien esta clave. Como tus datos solo están en este teléfono, no hay forma de
                recuperarla: si la olvidas, tocaría reiniciar todo.
              </Text>
            </View>
          </Tarjeta>
        )}

        {configurando && yaTiene && paso === 'actual' && (
          <View style={{ marginTop: space[7] }}>
            {intencion === 'quitar' ? (
              <Text style={[t.apoyoMed, { color: c.negativo, textAlign: 'center' }]}>
                Escribe tu clave actual para quitarla.
              </Text>
            ) : (
              <BotonSecundario
                texto="Quitar la clave"
                icono="lock-open"
                onPress={() => {
                  setIntencion('quitar')
                  setError('')
                  setPin('')
                }}
              />
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  )
}
