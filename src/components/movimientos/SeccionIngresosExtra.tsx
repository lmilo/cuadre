import { useState } from 'react'
import { Text, View } from 'react-native'
import { Agregar, CampoDinero, CampoTexto, FilaAccionesFormulario, FilaMonto, Rotulo, Tarjeta } from '../../components/ui'
import { space } from '../../constants/tokens'
import { fechaISO } from '../../lib/fecha'
import { IngresoExtra, useEstado } from '../../lib/store'
import { useTema } from '../../lib/tema'

type Edicion = 'nuevo' | { id: string } | null

export function SeccionIngresosExtra() {
  const { ingresosExtra, agregarIngresoExtra, editarIngresoExtra, borrarIngresoExtra } = useEstado()
  const { c, t } = useTema()

  const [edicion, setEdicion] = useState<Edicion>(null)
  const [nota, setNota] = useState('')
  const [monto, setMonto] = useState(0)

  function limpiar() {
    setEdicion(null)
    setNota('')
    setMonto(0)
  }

  function abrirEdicion(i: IngresoExtra) {
    setEdicion({ id: i.id })
    setNota(i.nota)
    setMonto(i.monto)
  }

  function guardar() {
    if (monto <= 0) return
    if (edicion && edicion !== 'nuevo') {
      editarIngresoExtra(edicion.id, { monto, nota: nota.trim() })
    } else {
      agregarIngresoExtra({ fecha: fechaISO(new Date()), monto, nota: nota.trim() })
    }
    limpiar()
  }

  return (
    <>
      <View style={{ marginTop: space[6] }}>
        <Rotulo>Ingresos extra</Rotulo>
      </View>
      <Tarjeta style={{ marginTop: space[2] }}>
        {ingresosExtra.length === 0 && <Text style={[t.apoyo, { color: c.texto3 }]}>Nada anotado todavía.</Text>}
        {ingresosExtra.map((i) => (
          <FilaMonto
            key={i.id}
            titulo={i.nota || 'Ingreso extra'}
            subtitulo={i.fecha}
            monto={i.monto}
            positivo
            onPress={() => abrirEdicion(i)}
            onBorrar={() => borrarIngresoExtra(i.id)}
          />
        ))}
        {edicion !== null ? (
          <View style={{ marginTop: space[3], gap: space[3] }}>
            <CampoTexto value={nota} onChangeText={setNota} placeholder="Nota (de qué fue)" />
            <CampoDinero pesos={monto} onCambio={setMonto} autoFocus />
            <FilaAccionesFormulario onCancelar={limpiar} onGuardar={guardar} />
          </View>
        ) : (
          <Agregar texto="Anotar ingreso extra" onPress={() => setEdicion('nuevo')} />
        )}
      </Tarjeta>
    </>
  )
}
