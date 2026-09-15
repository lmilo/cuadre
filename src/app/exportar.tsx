import { useState } from 'react'
import { Text, View } from 'react-native'
import { BotonGrande, BotonSecundario, Pantalla, Tarjeta } from '../components/ui'
import { space } from '../constants/tokens'
import { exportarBackupJson, exportarCsvMes } from '../lib/exportar'
import { mesISO } from '../lib/fecha'
import { useEstado } from '../lib/store'
import { useTema } from '../lib/tema'

export default function Exportar() {
  const estado = useEstado()
  const { marcarRespaldado } = estado
  const { c, t } = useTema()
  const [mensaje, setMensaje] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const mesActual = mesISO(new Date())
  const mesAnterior = mesISO(new Date(new Date().setMonth(new Date().getMonth() - 1)))
  const [mesElegido, setMesElegido] = useState(mesActual)

  async function sacarCsv() {
    setOcupado(true)
    try {
      const r = await exportarCsvMes(estado, mesElegido)
      if (r.compartido) marcarRespaldado(mesElegido, new Date().toISOString())
      setMensaje(
        r.compartido
          ? `Listo: ${r.nombreArchivo}`
          : `Guardado como ${r.nombreArchivo}, pero este teléfono no tiene con qué compartirlo.`
      )
    } catch (e) {
      setMensaje(e instanceof Error ? `No se pudo exportar: ${e.message}` : 'No se pudo exportar.')
    } finally {
      setOcupado(false)
    }
  }

  async function sacarJson() {
    setOcupado(true)
    try {
      const r = await exportarBackupJson(estado)
      setMensaje(
        r.compartido
          ? `Listo: ${r.nombreArchivo}`
          : `Guardado como ${r.nombreArchivo}, pero este teléfono no tiene con qué compartirlo.`
      )
    } catch (e) {
      setMensaje(e instanceof Error ? `No se pudo exportar: ${e.message}` : 'No se pudo exportar.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Pantalla titulo="Exportar" subtitulo="Sin nube, este es tu respaldo.">
      <Tarjeta>
        <Text style={[t.cuerpoMed, { color: c.texto }]}>CSV de un mes</Text>
        <Text style={[t.apoyo, { color: c.texto2, marginTop: 2 }]}>Para revisar en una hoja de cálculo.</Text>

        <View style={{ flexDirection: 'row', gap: space[3], marginTop: space[4] }}>
          <View style={{ flex: 1 }}>
            <BotonSecundario
              texto={mesElegido === mesActual ? '✓ Este mes' : 'Este mes'}
              icono="calendar-outline"
              onPress={() => setMesElegido(mesActual)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <BotonSecundario
              texto={mesElegido === mesAnterior ? '✓ Mes anterior' : 'Mes anterior'}
              icono="calendar-outline"
              onPress={() => setMesElegido(mesAnterior)}
            />
          </View>
        </View>

        <View style={{ marginTop: space[4] }}>
          <BotonGrande texto="EXPORTAR CSV" icono="document-text-outline" onPress={sacarCsv} disabled={ocupado} />
        </View>
      </Tarjeta>

      <Tarjeta style={{ marginTop: space[5] }}>
        <Text style={[t.cuerpoMed, { color: c.texto }]}>Respaldo completo (JSON)</Text>
        <Text style={[t.apoyo, { color: c.texto2, marginTop: 2 }]}>Todo lo guardado, por si cambias de teléfono.</Text>
        <View style={{ marginTop: space[4] }}>
          <BotonGrande texto="EXPORTAR RESPALDO" icono="cloud-download-outline" onPress={sacarJson} disabled={ocupado} />
        </View>
      </Tarjeta>

      {mensaje ? <Text style={[t.apoyo, { color: c.texto2, marginTop: space[5] }]}>{mensaje}</Text> : null}
    </Pantalla>
  )
}
