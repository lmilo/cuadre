import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Switch, Text, View } from 'react-native'
import { BotonSecundario, CampoTexto, Pantalla, Rotulo, Tarjeta, TextoMensaje } from '../../components/ui'
import { space } from '../../constants/tokens'
import { avisoDePrueba, estadoAvisos, EstadoAvisos } from '../../lib/avisos'
import { tienePin } from '../../lib/sesion'
import { useEstado } from '../../lib/store'
import { useMensaje } from '../../lib/useMensaje'
import { useTema } from '../../lib/tema'

export default function Perfil() {
  const { perfil, guardarPerfil, ajustes, guardarAjustes, reiniciarTodo } = useEstado()
  const { c, t } = useTema()
  const router = useRouter()
  const [nombre, setNombre] = useState(perfil.nombre)
  const [avisos, setAvisos] = useState<EstadoAvisos | null>(null)
  const [mensajePrueba, setMensajePrueba] = useState('')
  const [conPin, setConPin] = useState(false)
  const { mensaje, error, exito } = useMensaje()

  useFocusEffect(
    useCallback(() => {
      estadoAvisos().then(setAvisos)
      tienePin().then(setConPin)
    }, [])
  )

  async function probar() {
    const r = await avisoDePrueba(5)
    setMensajePrueba(r.ok ? 'Aviso programado: debería llegar en unos segundos.' : (r.motivo ?? 'No se pudo.'))
    estadoAvisos().then(setAvisos)
  }

  function confirmarReinicio() {
    Alert.alert('Reiniciar todo', 'Se borran todos los datos guardados. Esto no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Reiniciar', style: 'destructive', onPress: reiniciarTodo },
    ])
  }

  return (
    <Pantalla titulo="Yo">
      <Rotulo>Perfil</Rotulo>
      <Tarjeta style={{ marginTop: space[2], gap: space[3] }}>
        <CampoTexto value={nombre} onChangeText={setNombre} placeholder="Tu nombre" />
        <BotonSecundario
          texto="Guardar nombre"
          icono="checkmark"
          onPress={() => {
            if (!nombre.trim()) {
              error('Falta el nombre.')
              return
            }
            guardarPerfil({ nombre: nombre.trim() })
            exito('Nombre guardado.')
          }}
        />
        <TextoMensaje mensaje={mensaje} />
      </Tarjeta>

      <View style={{ marginTop: space[6] }}>
        <Rotulo>Recordatorios</Rotulo>
      </View>
      <Tarjeta style={{ marginTop: space[2] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[t.cuerpoMed, { color: c.texto, flex: 1 }]}>Avisar antes de que venza una deuda</Text>
          <Switch
            value={ajustes.avisarVencimientos}
            onValueChange={(v) => guardarAjustes({ avisarVencimientos: v })}
            trackColor={{ true: c.primario, false: c.borde }}
          />
        </View>

        {avisos && (
          <Text style={[t.apoyo, { color: c.texto3, marginTop: space[3] }]}>
            {avisos.modulo
              ? `Permiso: ${avisos.permiso} · ${avisos.programados} programado(s)`
              : 'Los avisos no están disponibles en Expo Go — funcionan en una build de desarrollo.'}
          </Text>
        )}

        <View style={{ marginTop: space[3] }}>
          <BotonSecundario texto="Probar el aviso ahora" icono="notifications-outline" onPress={probar} />
        </View>
        {mensajePrueba ? <Text style={[t.apoyo, { color: c.texto2, marginTop: space[2] }]}>{mensajePrueba}</Text> : null}
      </Tarjeta>

      <View style={{ marginTop: space[6] }}>
        <Rotulo>Seguridad</Rotulo>
      </View>
      <Tarjeta style={{ marginTop: space[2] }}>
        <BotonSecundario
          texto={conPin ? 'Cambiar la clave' : 'Poner una clave de acceso'}
          icono="lock-closed-outline"
          onPress={() => router.push('/pin?modo=configurar')}
        />
        <Text style={[t.apoyo, { color: c.texto3, marginTop: space[3] }]}>
          {conPin
            ? 'Cuadre pide esta clave cada vez que la abres.'
            : 'Sin clave, cualquiera que tenga el teléfono desbloqueado ve tu salario y tus deudas.'}
        </Text>
      </Tarjeta>

      <View style={{ marginTop: space[6] }}>
        <Rotulo>Datos</Rotulo>
      </View>
      <Tarjeta style={{ marginTop: space[2], gap: space[3] }}>
        <BotonSecundario texto="Exportar y respaldar" icono="share-outline" onPress={() => router.push('/exportar')} />
        <BotonSecundario texto="Reiniciar todo" icono="trash-outline" onPress={confirmarReinicio} />
      </Tarjeta>
    </Pantalla>
  )
}
