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
  SelectorNumero,
  Tarjeta,
  TextoMensaje,
} from '../../components/ui'
import { space } from '../../constants/tokens'
import { estaEnMora, totalDeuda } from '../../lib/calculos'
import { fechaISO } from '../../lib/fecha'
import { formatoCOP } from '../../lib/formato'
import { confirmarBorrar } from '../../lib/confirmarBorrar'
import { Abono, DeudaEntidad, DeudaPersona, PlanCuotas, useEstado } from '../../lib/store'
import { useMensaje } from '../../lib/useMensaje'
import { useTema } from '../../lib/tema'

function TarjetaDeuda({
  titulo,
  etiqueta,
  colorEtiqueta,
  fondoEtiqueta,
  saldoActual,
  saldoInicial,
  fechaVencimiento,
  plan,
  abonos,
  onAbonar,
  onPagarCuota,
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
  plan?: PlanCuotas
  abonos: Abono[]
  onAbonar: (monto: number) => void
  onPagarCuota?: (monto: number) => void
  onEditar: () => void
  onBorrar: () => void
}) {
  const { c, t } = useTema()
  const [abonando, setAbonando] = useState(false)
  const [monto, setMonto] = useState(0)
  const [pagandoCuota, setPagandoCuota] = useState(false)
  const [montoCuota, setMontoCuota] = useState(0)
  const { mensaje, error, exito, limpiar: limpiarMensaje } = useMensaje()
  const saldada = saldoActual === 0
  const enMora = !saldada && estaEnMora(fechaVencimiento, fechaISO(new Date()))

  return (
    <Tarjeta style={{ marginTop: space[3] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Pressable onPress={onEditar} accessibilityLabel={`Editar ${titulo}`} style={{ flex: 1 }}>
          <Text style={[t.cuerpoMed, { color: c.texto }]}>{titulo}</Text>
          {plan ? (
            <Text style={[t.apoyo, { color: enMora ? c.negativo : c.texto3 }]}>
              Cuota {plan.cuotaActual} de {plan.numeroCuotas}
              {fechaVencimiento ? (enMora ? ` · venció el ${fechaVencimiento}, en mora` : ` · vence el ${fechaVencimiento}`) : ''}
            </Text>
          ) : fechaVencimiento ? (
            <Text style={[t.apoyo, { color: enMora ? c.negativo : c.texto3 }]}>
              {enMora ? `Venció el ${fechaVencimiento}, en mora` : `Vence ${fechaVencimiento}`}
            </Text>
          ) : null}
        </Pressable>
        <Etiqueta texto={etiqueta} color={colorEtiqueta} fondo={fondoEtiqueta} />
      </View>

      <Text style={[t.plataM, { color: saldada ? c.texto3 : c.texto, marginTop: space[3] }]}>
        {formatoCOP(saldoActual)}
      </Text>
      <Text style={[t.apoyo, { color: c.texto3 }]}>
        de {formatoCOP(saldoInicial)} · pagado {formatoCOP(saldoInicial - saldoActual)}
      </Text>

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
        plan &&
        onPagarCuota &&
        (pagandoCuota ? (
          <View style={{ marginTop: space[3], gap: space[3] }}>
            <Text style={[t.apoyo, { color: c.texto3 }]}>
              Cuota {plan.cuotaActual}. Ajusta el valor si quedó mora o algún cargo extra.
            </Text>
            <CampoDinero pesos={montoCuota} onCambio={(v) => setMontoCuota(Math.min(v, saldoActual))} autoFocus />
            <TextoMensaje mensaje={mensaje} />
            <FilaAccionesFormulario
              textoGuardar="Confirmar pago"
              onCancelar={() => {
                setPagandoCuota(false)
                limpiarMensaje()
              }}
              onGuardar={() => {
                if (montoCuota <= 0) {
                  error('Falta el monto.')
                  return
                }
                onPagarCuota(montoCuota)
                setPagandoCuota(false)
                exito('Cuota pagada.')
              }}
            />
          </View>
        ) : (
          <View style={{ marginTop: space[3] }}>
            <BotonSecundario
              texto={`Pagar cuota ${plan.cuotaActual} · ${formatoCOP(Math.min(plan.valorCuota, saldoActual))}`}
              icono="checkmark-circle-outline"
              onPress={() => {
                limpiarMensaje()
                setMontoCuota(Math.min(plan.valorCuota, saldoActual))
                setPagandoCuota(true)
              }}
            />
            <TextoMensaje mensaje={mensaje} />
          </View>
        ))}

      {!saldada &&
        !plan &&
        (abonando ? (
          <View style={{ marginTop: space[3], gap: space[3] }}>
            <CampoDinero pesos={monto} onCambio={(v) => setMonto(Math.min(v, saldoActual))} autoFocus />
            <TextoMensaje mensaje={mensaje} />
            <FilaAccionesFormulario
              textoGuardar="Abonar"
              onCancelar={() => {
                setAbonando(false)
                setMonto(0)
                limpiarMensaje()
              }}
              onGuardar={() => {
                if (monto <= 0) {
                  error('Falta el monto.')
                  return
                }
                onAbonar(monto)
                setAbonando(false)
                setMonto(0)
                exito('Abono registrado.')
              }}
            />
          </View>
        ) : (
          <>
            <Agregar
              texto="Abonar"
              onPress={() => {
                limpiarMensaje()
                setAbonando(true)
              }}
            />
            <TextoMensaje mensaje={mensaje} />
          </>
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
    pagarCuotaDeudaEntidad,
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
  const [numeroCuotas, setNumeroCuotas] = useState(12)
  const [valorCuota, setValorCuota] = useState(0)
  const [cuotaActual, setCuotaActual] = useState(1)
  const { mensaje, error, exito, limpiar: limpiarMensaje } = useMensaje()

  function limpiarCampos() {
    setEdicion(null)
    setNombre('')
    setMonto(0)
    setVencimiento('')
    setDireccion('yo-debo')
    setNumeroCuotas(12)
    setValorCuota(0)
    setCuotaActual(1)
  }

  function cancelar() {
    limpiarCampos()
    limpiarMensaje()
  }

  function abrirEdicionEntidad(d: DeudaEntidad) {
    limpiarMensaje()
    setEdicion({ tipo: 'entidad', id: d.id })
    setNombre(d.entidad)
    setMonto(d.saldoInicial)
    setVencimiento(d.fechaVencimiento ?? '')
    setNumeroCuotas(d.plan?.numeroCuotas ?? 12)
    setValorCuota(d.plan?.valorCuota ?? 0)
    setCuotaActual(d.plan?.cuotaActual ?? 1)
  }

  function abrirEdicionPersona(d: DeudaPersona) {
    limpiarMensaje()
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
  function guardarEntidad() {
    if (!nombre.trim()) return error('Falta el nombre de la entidad.')
    if (monto <= 0) return error('Falta el valor total.')
    if (valorCuota <= 0) return error('Falta el valor de la cuota.')
    if (!vencimiento.trim()) return error('Falta la fecha de la cuota.')

    const plan: PlanCuotas = { numeroCuotas, valorCuota, cuotaActual: Math.min(cuotaActual, numeroCuotas) }
    const fechaVencimiento = vencimiento.trim()

    if (edicion?.id) {
      const original = deudasEntidad.find((d) => d.id === edicion.id)
      if (!original) return
      const delta = monto - original.saldoInicial
      editarDeudaEntidad(edicion.id, {
        entidad: nombre.trim(),
        saldoInicial: monto,
        saldoActual: Math.max(0, original.saldoActual + delta),
        plan,
        fechaVencimiento,
      })
    } else {
      agregarDeudaEntidad({ entidad: nombre.trim(), saldoInicial: monto, plan, fechaVencimiento })
    }
    limpiarCampos()
    exito('Deuda guardada.')
  }

  function guardarPersona() {
    if (!nombre.trim()) return error('Falta el nombre.')
    if (monto <= 0) return error('Falta el valor.')

    const fechaVencimiento = vencimiento.trim() || undefined

    if (edicion?.id) {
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
    limpiarCampos()
    exito('Deuda guardada.')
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

  function formularioEntidad() {
    return (
      <Tarjeta style={{ marginTop: space[3] }}>
        <View style={{ gap: space[4] }}>
          <CampoTexto value={nombre} onChangeText={setNombre} placeholder="Entidad (banco, financiera...)" autoFocus />
          <View>
            <Text style={[t.apoyo, { color: c.texto3, marginBottom: space[1] }]}>Valor total de la deuda</Text>
            <CampoDinero pesos={monto} onCambio={setMonto} />
          </View>
          <View>
            <Text style={[t.apoyo, { color: c.texto3, marginBottom: space[1] }]}>Valor de cada cuota</Text>
            <CampoDinero pesos={valorCuota} onCambio={setValorCuota} />
          </View>
          <SelectorNumero
            titulo="Número de cuotas"
            valor={numeroCuotas}
            onCambio={setNumeroCuotas}
            min={1}
            max={360}
          />
          <SelectorNumero
            titulo="Vas en la cuota"
            descripcion={`De ${numeroCuotas}`}
            valor={Math.min(cuotaActual, numeroCuotas)}
            onCambio={setCuotaActual}
            min={1}
            max={numeroCuotas}
          />
          <View>
            <Text style={[t.apoyo, { color: c.texto3, marginBottom: space[1] }]}>
              Fecha de esa cuota (si ya se venció, la deuda queda en mora)
            </Text>
            <CampoFecha valor={vencimiento || undefined} onCambio={setVencimiento} />
          </View>
          <TextoMensaje mensaje={mensaje} />
          <FilaAccionesFormulario onCancelar={cancelar} onGuardar={guardarEntidad} />
        </View>
      </Tarjeta>
    )
  }

  function formularioPersona() {
    return (
      <Tarjeta style={{ marginTop: space[3] }}>
        <View style={{ gap: space[3] }}>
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
          <CampoTexto value={nombre} onChangeText={setNombre} placeholder="Nombre de la persona" autoFocus />
          <CampoDinero pesos={monto} onCambio={setMonto} />
          <CampoFecha valor={vencimiento || undefined} onCambio={setVencimiento} />
          <TextoMensaje mensaje={mensaje} />
          <FilaAccionesFormulario onCancelar={cancelar} onGuardar={guardarPersona} />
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
          plan={d.plan}
          abonos={d.abonos}
          onAbonar={(m) => abonarDeudaEntidad(d.id, m, fechaISO(new Date()))}
          onPagarCuota={d.plan ? (m) => pagarCuotaDeudaEntidad(d.id, m, fechaISO(new Date())) : undefined}
          onEditar={() => abrirEdicionEntidad(d)}
          onBorrar={() => confirmarBorrar(d.entidad, () => borrarDeudaEntidad(d.id))}
        />
      ))}
      {edicion?.tipo === 'entidad' ? (
        formularioEntidad()
      ) : (
        <>
          <Agregar
            texto="Agregar deuda a una entidad"
            onPress={() => {
              limpiarMensaje()
              setEdicion({ tipo: 'entidad' })
            }}
          />
          <TextoMensaje mensaje={mensaje} />
        </>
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
          onBorrar={() => confirmarBorrar(d.persona, () => borrarDeudaPersona(d.id))}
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
          onBorrar={() => confirmarBorrar(d.persona, () => borrarDeudaPersona(d.id))}
        />
      ))}

      {edicion?.tipo === 'persona' ? (
        formularioPersona()
      ) : (
        <>
          <Agregar
            texto="Agregar deuda con una persona"
            onPress={() => {
              limpiarMensaje()
              setEdicion({ tipo: 'persona' })
            }}
          />
          <TextoMensaje mensaje={mensaje} />
        </>
      )}
    </Pantalla>
  )
}
