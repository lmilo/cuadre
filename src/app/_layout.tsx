import { Stack, usePathname, useRouter } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { ReactNode, useEffect } from 'react'
import { Pressable, Text, View } from 'react-native'
import { radius, space } from '../constants/tokens'
import { BloqueoProvider, useBloqueo } from '../lib/bloqueo'
import { EstadoProvider, useEstado } from '../lib/store'
import { useTema } from '../lib/tema'

SplashScreen.preventAutoHideAsync().catch(() => {})

/** Pantalla de fallo: Expo Router la usa cuando algo revienta al renderizar. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  const { c, t, tq } = useTema()

  return (
    <View style={{ flex: 1, backgroundColor: c.fondo, padding: space[5], justifyContent: 'center' }}>
      <Text style={[t.titulo, { color: c.texto }]}>Algo se dañó</Text>
      <Text style={[t.cuerpo, { color: c.texto2, marginTop: space[3] }]}>
        Tus datos siguen guardados, no se perdió nada. Puedes volver a intentar.
      </Text>
      <Pressable
        onPress={retry}
        accessibilityRole="button"
        accessibilityLabel="Intentar otra vez"
        style={{
          backgroundColor: c.primario,
          minHeight: tq.boton,
          borderRadius: radius.lg,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: space[7],
        }}
      >
        <Text style={[t.boton, { color: c.sobreOscuro }]}>INTENTAR OTRA VEZ</Text>
      </Pressable>
      <Text style={[t.apoyo, { color: c.texto3, marginTop: space[6] }]} numberOfLines={4}>
        {error.message}
      </Text>
    </View>
  )
}

/**
 * Si el storage no se pudo leer, NO se sigue de largo: seguir de largo dispara el
 * guardado y sobrescribe lo que hubiera en disco con un estado vacío. Se avisa y se
 * pide una decisión explícita antes de dejar que la app vuelva a escribir.
 */
function AvisoLecturaFallo({ onContinuar }: { onContinuar: () => void }) {
  const { c, t, tq } = useTema()
  return (
    <View style={{ flex: 1, backgroundColor: c.fondo, padding: space[5], justifyContent: 'center' }}>
      <Text style={[t.titulo, { color: c.texto }]}>No pudimos leer tus datos</Text>
      <Text style={[t.cuerpo, { color: c.texto2, marginTop: space[3] }]}>
        Algo falló al abrir lo que tenías guardado en este teléfono. Si sigues, Cuadre empieza de
        cero — pero mientras no toques nada, lo que había en el teléfono sigue intacto.
      </Text>
      <Pressable
        onPress={onContinuar}
        accessibilityRole="button"
        accessibilityLabel="Entiendo, empezar de cero"
        style={{
          backgroundColor: c.primario,
          minHeight: tq.boton,
          borderRadius: radius.lg,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: space[7],
        }}
      >
        <Text style={[t.boton, { color: c.sobreOscuro }]}>ENTIENDO, EMPEZAR DE CERO</Text>
      </Pressable>
    </View>
  )
}

/** Sin perfil configurado va a la bienvenida; con clave activa y sin desbloquear va al PIN. */
function Guardia({ children }: { children: ReactNode }) {
  const { c } = useTema()
  const router = useRouter()
  const ruta = usePathname()
  const { configurado, cargando: cargandoEstado, lecturaFallo, confirmarEmpezarDeCero } = useEstado()
  const { cargando: cargandoBloqueo, protegida, desbloqueada } = useBloqueo()

  const listo = !cargandoEstado && !cargandoBloqueo

  useEffect(() => {
    if (!listo || lecturaFallo) return
    SplashScreen.hideAsync().catch(() => {})
    if (!configurado) {
      if (ruta !== '/bienvenida') router.replace('/bienvenida')
      return
    }
    if (protegida && !desbloqueada) {
      if (ruta !== '/pin') router.replace('/pin')
    }
  }, [listo, lecturaFallo, configurado, protegida, desbloqueada, ruta, router])

  if (!listo) return <View style={{ flex: 1, backgroundColor: c.fondo }} />
  if (lecturaFallo) return <AvisoLecturaFallo onContinuar={confirmarEmpezarDeCero} />

  const redirigiendo =
    (!configurado && ruta !== '/bienvenida') || (configurado && protegida && !desbloqueada && ruta !== '/pin')
  if (redirigiendo) return <View style={{ flex: 1, backgroundColor: c.fondo }} />

  return <>{children}</>
}

export default function RootLayout() {
  const { c, esOscuro } = useTema()

  return (
    <EstadoProvider>
      <BloqueoProvider>
        <StatusBar style={esOscuro ? 'light' : 'dark'} />
        <Guardia>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.fondo },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="bienvenida" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="pin" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="exportar" />
          </Stack>
        </Guardia>
      </BloqueoProvider>
    </EstadoProvider>
  )
}
