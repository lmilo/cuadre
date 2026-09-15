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
import { EgresoExtra, useEstado } from '../../lib/store'
import { useMensaje } from '../../lib/useMensaje'
import { useTema } from '../../lib/tema'

type Edicion = 'nuevo' | { id: string } | null

/**
 * Gastos puntuales: un pago de una sola vez para algo específico (no es
 * recurrente como un egreso fijo). Los abonos y pagos de cuota de una deuda
 * también caen aquí solos (ver `abonarDeudaEntidad`/`pagarCuotaDeudaEntidad` en
 * el store) — borrar esa entrada NO deshace el abono en la deuda, es solo el
 * renglón del movimiento.
 */
export function SeccionGastosVariables() {
  const { egresosExtra, agregarEgresoExtra, editarEgresoExtra, borrarEgresoExtra } = useEstado()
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

  function abrirEdicion(e: EgresoExtra) {
    limpiarMensaje()
    setEdicion({ id: e.id })
    setNota(e.nota)
    setMonto(e.monto)
  }

  function guardar() {
    if (monto <= 0) {
      error('Falta el monto.')
      return
    }
    if (edicion && edicion !== 'nuevo') {
      editarEgresoExtra(edicion.id, { monto, nota: nota.trim() })
    } else {
      agregarEgresoExtra({ fecha: fechaISO(new Date()), monto, nota: nota.trim() })
    }
    limpiarCampos()
    exito('Gasto anotado.')
  }

  return (
    <SeccionColapsable titulo="Gastos puntuales">
      <Tarjeta>
        {egresosExtra.length === 0 && <Text style={[t.apoyo, { color: c.texto3 }]}>Nada anotado todavía.</Text>}
        {egresosExtra.map((e) => (
          <FilaMonto
            key={e.id}
            titulo={e.nota || 'Gasto puntual'}
            subtitulo={e.fecha}
            monto={e.monto}
            positivo={false}
            onPress={() => abrirEdicion(e)}
            onBorrar={() => confirmarBorrar(e.nota || 'Gasto puntual', () => borrarEgresoExtra(e.id))}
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
              texto="Anotar gasto puntual"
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
