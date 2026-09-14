import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { BotonGrande, CampoDinero, CampoTexto, Pantalla } from '../components/ui'
import { space } from '../constants/tokens'
import { useEstado } from '../lib/store'
import { useTema } from '../lib/tema'

export default function Bienvenida() {
  const { configurar } = useEstado()
  const { c, t } = useTema()
  const router = useRouter()
  const [nombre, setNombre] = useState('')
  const [salario, setSalario] = useState(0)

  function empezar() {
    configurar(
      { nombre: nombre.trim() },
      salario > 0 ? { nombre: 'Salario', monto: salario, esSalario: true } : undefined
    )
    router.replace('/(tabs)/resumen')
  }

  return (
    <Pantalla titulo="Bienvenido a Cuadre" subtitulo="Un par de datos para empezar. El resto lo agregas cuando quieras.">
      <Text style={[t.subtitulo, { color: c.texto, marginBottom: space[2] }]}>¿Cómo te llamas?</Text>
      <CampoTexto value={nombre} onChangeText={setNombre} placeholder="Tu nombre" />

      <Text style={[t.subtitulo, { color: c.texto, marginTop: space[6], marginBottom: space[2] }]}>
        ¿Cuánto ganas al mes?
      </Text>
      <CampoDinero pesos={salario} onCambio={setSalario} />
      <Text style={[t.apoyo, { color: c.texto3, marginTop: space[2] }]}>
        El sueldo bruto, antes de descuentos. Cuadre le suma el auxilio de transporte y le resta
        salud y pensión por su cuenta.
      </Text>

      <View style={{ marginTop: space[8] }}>
        <BotonGrande texto="EMPEZAR" icono="arrow-forward" onPress={empezar} disabled={!nombre.trim()} />
      </View>
    </Pantalla>
  )
}
