import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  Agregar,
  BotonSecundario,
  CampoDinero,
  CampoTexto,
  FilaAccionesFormulario,
  FilaMonto,
  SeccionColapsable,
  Tarjeta,
  TextoMensaje,
} from '../../components/ui'
import { space } from '../../constants/tokens'
import { netoSalario, yaLlegoEsteMes } from '../../lib/calculos'
import { formatoCOP } from '../../lib/formato'
import { confirmarBorrar } from '../../lib/confirmarBorrar'
import { IngresoFijo, useEstado } from '../../lib/store'
import { useTema } from '../../lib/tema'
import { useMensaje } from '../../lib/useMensaje'

function SelectorDia({ valor, onCambio }: { valor?: number; onCambio: (v: number | undefined) => void }) {
  const { c, t } = useTema()
  const puedeRestar = valor !== undefined
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View>
        <Text style={[t.cuerpoMed, { color: c.texto }]}>Día de pago</Text>
        <Text style={[t.apoyo, { color: c.texto3 }]}>Opcional. Sin esto se asume disponible desde el día 1.</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
        <Pressable
          onPress={() => puedeRestar && onCambio(valor <= 1 ? undefined : valor - 1)}
          disabled={!puedeRestar}
          hitSlop={8}
          accessibilityLabel="Un día antes"
          style={{ opacity: puedeRestar ? 1 : 0.35 }}
        >
          <Ionicons name="remove-circle-outline" size={26} color={c.primario} />
        </Pressable>
        <Text style={[t.cuerpoMed, { color: c.texto, minWidth: 20, textAlign: 'center' }]}>{valor ?? '—'}</Text>
        <Pressable
          onPress={() => onCambio(Math.min(31, (valor ?? 0) + 1))}
          hitSlop={8}
          accessibilityLabel="Un día después"
        >
          <Ionicons name="add-circle-outline" size={26} color={c.primario} />
        </Pressable>
      </View>
    </View>
  )
}

type Edicion = 'nuevo' | { id: string } | null

export function SeccionIngresosFijos() {
  const { ingresosFijos, agregarIngresoFijo, editarIngresoFijo, borrarIngresoFijo } = useEstado()
  const { c, t } = useTema()

  const [edicion, setEdicion] = useState<Edicion>(null)
  const [nombre, setNombre] = useState('')
  const [monto, setMonto] = useState(0)
  const [esSalario, setEsSalario] = useState(false)
  const [diaPago, setDiaPago] = useState<number | undefined>(undefined)
  const { mensaje, error, exito, limpiar: limpiarMensaje } = useMensaje()

  const diaDeHoy = new Date().getDate()

  function limpiarCampos() {
    setEdicion(null)
    setNombre('')
    setMonto(0)
    setEsSalario(false)
    setDiaPago(undefined)
  }

  function cancelar() {
    limpiarCampos()
    limpiarMensaje()
  }

  function abrirEdicion(i: IngresoFijo) {
    limpiarMensaje()
    setEdicion({ id: i.id })
    setNombre(i.nombre)
    setMonto(i.monto)
    setEsSalario(Boolean(i.esSalario))
    setDiaPago(i.diaPago)
  }

  function guardar() {
    if (monto <= 0) {
      error('Falta el monto.')
      return
    }
    const datos = { nombre: nombre.trim() || 'Ingreso fijo', monto, esSalario, diaPago }
    if (edicion && edicion !== 'nuevo') editarIngresoFijo(edicion.id, datos)
    else agregarIngresoFijo(datos)
    limpiarCampos()
    exito('Ingreso fijo guardado.')
  }

  return (
    <SeccionColapsable titulo="Ingresos fijos" marginTop={0}>
      <Tarjeta>
        {ingresosFijos.length === 0 && <Text style={[t.apoyo, { color: c.texto3 }]}>Nada anotado todavía.</Text>}
        {ingresosFijos.map((i) => {
          const neto = i.esSalario ? netoSalario(i.monto) : null
          const yaLlego = yaLlegoEsteMes(i, diaDeHoy)
          const partes: string[] = []
          if (i.diaPago) partes.push(yaLlego ? `Ya pagó el ${i.diaPago}` : `Paga el ${i.diaPago}, todavía no`)
          if (neto)
            partes.push(
              `Bruto ${formatoCOP(neto.bruto)} · Auxilio +${formatoCOP(neto.auxilioTransporte)} · Descuentos -${formatoCOP(neto.salud + neto.pension)}`
            )
          return (
            <FilaMonto
              key={i.id}
              titulo={i.nombre}
              subtitulo={partes.length > 0 ? partes.join(' · ') : undefined}
              monto={neto ? neto.neto : i.monto}
              positivo
              atenuado={!yaLlego}
              onPress={() => abrirEdicion(i)}
              onBorrar={() => confirmarBorrar(i.nombre, () => borrarIngresoFijo(i.id))}
            />
          )
        })}

        {edicion !== null ? (
          <View style={{ marginTop: space[3], gap: space[3] }}>
            <CampoTexto value={nombre} onChangeText={setNombre} placeholder="Nombre (salario, arriendo que cobras...)" />
            <CampoDinero pesos={monto} onCambio={setMonto} autoFocus />
            <BotonSecundario
              texto={esSalario ? '✓ Es un salario con descuentos de ley' : 'Es un salario con descuentos de ley'}
              icono={esSalario ? 'checkbox-outline' : 'square-outline'}
              onPress={() => setEsSalario((v) => !v)}
            />
            {esSalario && (
              <Text style={[t.apoyo, { color: c.texto3 }]}>
                Se le suma el auxilio de transporte (si aplica) y se le restan salud y pensión.
              </Text>
            )}
            <SelectorDia valor={diaPago} onCambio={setDiaPago} />
            <TextoMensaje mensaje={mensaje} />
            <FilaAccionesFormulario onCancelar={cancelar} onGuardar={guardar} />
          </View>
        ) : (
          <>
            <Agregar
              texto="Agregar ingreso fijo"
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
