import { useState } from 'react'
import { Text, View } from 'react-native'
import {
  Agregar,
  CampoDinero,
  CampoTexto,
  FilaAccionesFormulario,
  FilaMonto,
  SeccionColapsable,
  Tarjeta,
  TextoMensaje,
} from '../../components/ui'
import { space } from '../../constants/tokens'
import { fechaISO } from '../../lib/fecha'
import { confirmarBorrar } from '../../lib/confirmarBorrar'
import { IngresoExtra, useEstado } from '../../lib/store'
import { useMensaje } from '../../lib/useMensaje'
import { useTema } from '../../lib/tema'

type Edicion = 'nuevo' | { id: string } | null

export function SeccionIngresosExtra() {
  const { ingresosExtra, agregarIngresoExtra, editarIngresoExtra, borrarIngresoExtra } = useEstado()
  const { c, t } = useTema()

  const [edicion, setEdicion] = useState<Edicion>(null)
  const [nota, setNota] = useState('')
  const [monto, setMonto] = useState(0)
  const { mensaje, error, exito, limpiar: limpiarMensaje } = useMensaje()

  function limpiarCampos() {
    setEdicion(null)
    setNota('')
    setMonto(0)
  }

  function cancelar() {
    limpiarCampos()
    limpiarMensaje()
  }

  function abrirEdicion(i: IngresoExtra) {
    limpiarMensaje()
    setEdicion({ id: i.id })
    setNota(i.nota)
    setMonto(i.monto)
  }

  function guardar() {
    if (monto <= 0) {
      error('Falta el monto.')
      return
    }
    if (edicion && edicion !== 'nuevo') {
      editarIngresoExtra(edicion.id, { monto, nota: nota.trim() })
    } else {
      agregarIngresoExtra({ fecha: fechaISO(new Date()), monto, nota: nota.trim() })
    }
    limpiarCampos()
    exito('Ingreso anotado.')
  }

  return (
    <SeccionColapsable titulo="Ingresos extra">
      <Tarjeta>
        {ingresosExtra.length === 0 && <Text style={[t.apoyo, { color: c.texto3 }]}>Nada anotado todavía.</Text>}
        {ingresosExtra.map((i) => (
          <FilaMonto
            key={i.id}
            titulo={i.nota || 'Ingreso extra'}
            subtitulo={i.fecha}
            monto={i.monto}
            positivo
            onPress={() => abrirEdicion(i)}
            onBorrar={() => confirmarBorrar(i.nota || 'Ingreso extra', () => borrarIngresoExtra(i.id))}
          />
        ))}
        {edicion !== null ? (
          <View style={{ marginTop: space[3], gap: space[3] }}>
            <CampoTexto value={nota} onChangeText={setNota} placeholder="Nota (de qué fue)" />
            <CampoDinero pesos={monto} onCambio={setMonto} autoFocus />
            <TextoMensaje mensaje={mensaje} />
            <FilaAccionesFormulario onCancelar={cancelar} onGuardar={guardar} />
          </View>
        ) : (
          <>
            <Agregar
              texto="Anotar ingreso extra"
              onPress={() => {
                limpiarMensaje()
                setEdicion('nuevo')
              }}
            />
            <TextoMensaje mensaje={mensaje} />
          </>
        )}
      </Tarjeta>
    </SeccionColapsable>
  )
}
