import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { useEffect } from 'react'
import { sincronizarTodasLasDeudas } from '../../lib/avisos'
import { useEstado } from '../../lib/store'
import { useTema } from '../../lib/tema'

export default function TabsLayout() {
  const { c, tq } = useTema()
  const { deudasEntidad, deudasPersona, ajustes } = useEstado()

  /**
   * Reconcilia los recordatorios cada vez que la lista de deudas o el ajuste cambian:
   * altas, ediciones de fecha, borrados y el toggle de "avisar" quedan siempre al día
   * sin que cada pantalla tenga que acordarse de llamarlo por su cuenta.
   */
  useEffect(() => {
    const items = [
      ...deudasEntidad.map((d) => ({ id: d.id, titulo: d.entidad, fechaVencimiento: d.fechaVencimiento })),
      ...deudasPersona.map((d) => ({ id: d.id, titulo: d.persona, fechaVencimiento: d.fechaVencimiento })),
    ]
    sincronizarTodasLasDeudas(items, ajustes.avisarVencimientos).catch(() => {})
  }, [deudasEntidad, deudasPersona, ajustes.avisarVencimientos])

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primario,
        tabBarInactiveTintColor: c.texto3,
        tabBarStyle: { backgroundColor: c.tarjeta, borderTopColor: c.borde, height: tq.tab },
      }}
    >
      <Tabs.Screen
        name="resumen"
        options={{
          title: 'Resumen',
          tabBarIcon: ({ color, size }) => <Ionicons name="pie-chart-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="movimientos"
        options={{
          title: 'Movimientos',
          tabBarIcon: ({ color, size }) => <Ionicons name="swap-vertical-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="deudas"
        options={{
          title: 'Deudas',
          tabBarIcon: ({ color, size }) => <Ionicons name="document-text-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Yo',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  )
}
