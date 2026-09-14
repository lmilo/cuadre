import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { CampoFecha } from '../../components/CampoFecha'
import { DonaDeudas } from '../../components/DonaDeudas'
import {
  Agregar,
  BotonSecundario,
  CampoDinero,
  CampoTexto,
  Etiqueta,
  FilaAccionesFormulario,
  Pantalla,
  Rotulo,
  Tarjeta,
} from '../../components/ui'
import { space } from '../../constants/tokens'
import { totalDeuda } from '../../lib/calculos'
import { fechaISO } from '../../lib/fecha'
import { formatoCOP } from '../../lib/formato'
import { Abono, DeudaEntidad, DeudaPersona, useEstado } from '../../lib/store'
import { useTema } from '../../lib/tema'

function TarjetaDeuda({
  titulo,
  etiqueta,
  colorEtiqueta,
  fondoEtiqueta,
  saldoActual,
  saldoInicial,
  fechaVencimiento,
  abonos,
  onAbonar,
  onEditar,
  onBorrar,
}: {
  titulo: string
  etiqueta: string
  colorEtiqueta: string
  fondoEtiqueta: string
  saldoActual: number
  saldoInicial: number
  fechaVencimiento?: string
  abonos: Abono[]
  onAbonar: (monto: number) => void
  onEditar: () => void
  onBorrar: () => void
}) {
  const { c, t } = useTema()
  const [abonando, setAbonando] = useState(false)
  const [monto, setMonto] = useState(0)
  const saldada = saldoActual === 0

  return (
    <Tarjeta style={{ marginTop: space[3] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Pressable onPress={onEditar} accessibilityLabel={`Editar ${titulo}`} style={{ flex: 1 }}>
          <Text style={[t.cuerpoMed, { color: c.texto }]}>{titulo}</Text>
          {fechaVencimiento ? <Text style={[t.apoyo, { color: c.texto3 }]}>Vence {fechaVencimiento}</Text> : null}
        </Pressable>
        <Etiqueta texto={etiqueta} color={colorEtiqueta} fondo={fondoEtiqueta} />
      </View>

      <Text style={[t.plataM, { color: saldada ? c.texto3 : c.texto, marginTop: space[3] }]}>
        {formatoCOP(saldoActual)}
      </Text>
      <Text style={[t.apoyo, { color: c.texto3 }]}>de {formatoCOP(saldoInicial)}</Text>

      {abonos.length > 0 && (
        <View style={{ marginTop: space[3] }}>
          {abonos.slice(0, 3).map((a) => (
            <Text key={a.id} style={[t.apoyo, { color: c.texto2 }]}>
              {a.fecha} · abonó {formatoCOP(a.monto)}
            </Text>
          ))}
        </View>
      )}

      {!saldada &&
        (abonando ? (
          <View style={{ marginTop: space[3], gap: space[3] }}>
            <CampoDinero pesos={monto} onCambio={setMonto} autoFocus />
            <FilaAccionesFormulario
              textoGuardar="Abonar"
              onCancelar={() => {
                setAbonando(false)
                setMonto(0)
              }}
              onGuardar={() => {
                if (monto <= 0) return
                onAbonar(monto)
                setAbonando(false)
                setMonto(0)
              }}
            />
          </View>
        ) : (
          <Agregar texto="Abonar" onPress={() => setAbonando(true)} />
        ))}

      <Pressable onPress={onBorrar} style={{ marginTop: space[4] }} accessibilityLabel={`Borrar ${titulo}`}>
        <Text style={[t.apoyo, { color: c.texto3 }]}>Borrar</Text>
      </Pressable>
    </Tarjeta>
  )
}

type Edicion = { tipo: 'entidad' | 'persona'; id?: string } | null

export default function Deudas() {
  const {
    deudasEntidad,
    deudasPersona,
    agregarDeudaEntidad,
    editarDeudaEntidad,
    borrarDeudaEntidad,
    abonarDeudaEntidad,
    agregarDeudaPersona,
    editarDeudaPersona,
    borrarDeudaPersona,
    abonarDeudaPersona,
  } = useEstado()
  const { c, t } = useTema()

  const [edicion, setEdicion] = useState<Edicion>(null)
  const [nombre, setNombre] = useState('')
  const [monto, setMonto] = useState(0)
  const [vencimiento, setVencimiento] = useState('')
  const [direccion, setDireccion] = useState<DeudaPersona['direccion']>('yo-debo')

  function limpiar() {
    setEdicion(null)
    setNombre('')
    setMonto(0)
    setVencimiento('')
    setDireccion('yo-debo')
  }

  function abrirEdicionEntidad(d: DeudaEntidad) {
    setEdicion({ tipo: 'entidad', id: d.id })
    setNombre(d.entidad)
    setMonto(d.saldoInicial)
    setVencimiento(d.fechaVencimiento ?? '')
  }

  function abrirEdicionPersona(d: DeudaPersona) {
    setEdicion({ tipo: 'persona', id: d.id })
    setNombre(d.persona)
    setMonto(d.saldoInicial)
    setVencimiento(d.fechaVencimiento ?? '')
    setDireccion(d.direccion)
  }

  /**
   * Al editar el monto de una deuda que ya tiene abonos, el saldo actual se corre por
   * la misma diferencia — así "de $X" y los abonos ya hechos siguen siendo coherentes
   * en vez de que el saldo actual quede huérfano del saldo inicial nuevo.
   */
  function guardar() {
    if (!edicion || !nombre.trim() || monto <= 0) return
    const fechaVencimiento = vencimiento.trim() || undefined

    if (edicion.tipo === 'entidad') {
      if (edicion.id) {
        const original = deudasEntidad.find((d) => d.id === edicion.id)
        if (!original) return
        const delta = monto - original.saldoInicial
        editarDeudaEntidad(edicion.id, {
          entidad: nombre.trim(),
          fechaVencimiento,
          saldoInicial: monto,
          saldoActual: Math.max(0, original.saldoActual + delta),
        })
      } else {
        agregarDeudaEntidad({ entidad: nombre.trim(), saldoInicial: monto, fechaVencimiento })
      }
    } else {
      if (edicion.id) {
        const original = deudasPersona.find((d) => d.id === edicion.id)
        if (!original) return
        const delta = monto - original.saldoInicial
        editarDeudaPersona(edicion.id, {
          persona: nombre.trim(),
          direccion,
          fechaVencimiento,
          saldoInicial: monto,
          saldoActual: Math.max(0, original.saldoActual + delta),
        })
      } else {
        agregarDeudaPersona({ persona: nombre.trim(), direccion, saldoInicial: monto, fechaVencimiento })
      }
    }
    limpiar()
  }

  const yoDeboPersonas = deudasPersona.filter((d) => d.direccion === 'yo-debo')
  const meDebenPersonas = deudasPersona.filter((d) => d.direccion === 'me-deben')

  const composicion = useMemo(
    () => ({
      entidades: totalDeuda(deudasEntidad),
      yoDeboPersonas: totalDeuda(yoDeboPersonas),
      meDebenPersonas: totalDeuda(meDebenPersonas),
    }),
    [deudasEntidad, yoDeboPersonas, meDebenPersonas]
  )

  function formulario() {
    if (!edicion) return null
    return (
      <Tarjeta style={{ marginTop: space[3] }}>
        <View style={{ gap: space[3] }}>
          {edicion.tipo === 'persona' && (
            <View style={{ flexDirection: 'row', gap: space[3] }}>
              <View style={{ flex: 1 }}>
                <BotonSecundario
                  texto={direccion === 'yo-debo' ? '✓ Yo debo' : 'Yo debo'}
                  icono="arrow-up-circle-outline"
                  onPress={() => setDireccion('yo-debo')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BotonSecundario
                  texto={direccion === 'me-deben' ? '✓ Me deben' : 'Me deben'}
                  icono="arrow-down-circle-outline"
                  onPress={() => setDireccion('me-deben')}
                />
              </View>
            </View>
          )}
          <CampoTexto
            value={nombre}
            onChangeText={setNombre}
            placeholder={edicion.tipo === 'entidad' ? 'Entidad (banco, financiera...)' : 'Nombre de la persona'}
            autoFocus
          />
          <CampoDinero pesos={monto} onCambio={setMonto} />
          <CampoFecha valor={vencimiento || undefined} onCambio={setVencimiento} />
          <FilaAccionesFormulario onCancelar={limpiar} onGuardar={guardar} />
        </View>
      </Tarjeta>
    )
  }

  return (
    <Pantalla titulo="Deudas">
      <DonaDeudas {...composicion} />

      <Rotulo>A entidades</Rotulo>
      {deudasEntidad.length === 0 && (
        <Text style={[t.apoyo, { color: c.texto3, marginTop: space[2] }]}>Nada anotado todavía.</Text>
      )}
      {deudasEntidad.map((d: DeudaEntidad) => (
        <TarjetaDeuda
          key={d.id}
          titulo={d.entidad}
          etiqueta="DEBO"
          colorEtiqueta={c.negativo}
          fondoEtiqueta={c.negativoSuave}
          saldoActual={d.saldoActual}
          saldoInicial={d.saldoInicial}
          fechaVencimiento={d.fechaVencimiento}
          abonos={d.abonos}
          onAbonar={(m) => abonarDeudaEntidad(d.id, m, fechaISO(new Date()))}
          onEditar={() => abrirEdicionEntidad(d)}
          onBorrar={() => borrarDeudaEntidad(d.id)}
        />
      ))}
      {edicion?.tipo === 'entidad' ? (
        formulario()
      ) : (
        <Agregar texto="Agregar deuda a una entidad" onPress={() => setEdicion({ tipo: 'entidad' })} />
      )}

      <View style={{ marginTop: space[7] }}>
        <Rotulo>A personas — yo debo</Rotulo>
      </View>
      {yoDeboPersonas.length === 0 && (
        <Text style={[t.apoyo, { color: c.texto3, marginTop: space[2] }]}>Nada anotado todavía.</Text>
      )}
      {yoDeboPersonas.map((d) => (
        <TarjetaDeuda
          key={d.id}
          titulo={d.persona}
          etiqueta="DEBO"
          colorEtiqueta={c.negativo}
          fondoEtiqueta={c.negativoSuave}
          saldoActual={d.saldoActual}
          saldoInicial={d.saldoInicial}
          fechaVencimiento={d.fechaVencimiento}
          abonos={d.abonos}
          onAbonar={(m) => abonarDeudaPersona(d.id, m, fechaISO(new Date()))}
          onEditar={() => abrirEdicionPersona(d)}
          onBorrar={() => borrarDeudaPersona(d.id)}
        />
      ))}

      <View style={{ marginTop: space[7] }}>
        <Rotulo>A personas — me deben</Rotulo>
      </View>
      {meDebenPersonas.length === 0 && (
        <Text style={[t.apoyo, { color: c.texto3, marginTop: space[2] }]}>Nada anotado todavía.</Text>
      )}
      {meDebenPersonas.map((d) => (
        <TarjetaDeuda
          key={d.id}
          titulo={d.persona}
          etiqueta="ME DEBEN"
          colorEtiqueta={c.positivo}
          fondoEtiqueta={c.positivoSuave}
          saldoActual={d.saldoActual}
          saldoInicial={d.saldoInicial}
          fechaVencimiento={d.fechaVencimiento}
          abonos={d.abonos}
          onAbonar={(m) => abonarDeudaPersona(d.id, m, fechaISO(new Date()))}
          onEditar={() => abrirEdicionPersona(d)}
          onBorrar={() => borrarDeudaPersona(d.id)}
        />
      ))}

      {edicion?.tipo === 'persona' ? (
        formulario()
      ) : (
        <Agregar texto="Agregar deuda con una persona" onPress={() => setEdicion({ tipo: 'persona' })} />
      )}
    </Pantalla>
  )
}
