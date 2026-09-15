import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  Agregar,
  BotonSecundario,
  CampoDinero,
  CampoTexto,
  FilaAccionesFormulario,
  FilaMonto,
  SeccionColapsable,
  SelectorNumero,
  Tarjeta,
  TextoMensaje,
} from '../../components/ui'
import { CATEGORIAS_EGRESO, categoriaPorId } from '../../constants/categorias'
import { radius, space } from '../../constants/tokens'
import { estaEnMora } from '../../lib/calculos'
import { fechaISO } from '../../lib/fecha'
import { formatoCOP } from '../../lib/formato'
import { confirmarBorrar } from '../../lib/confirmarBorrar'
import { EgresoFijo, useEstado } from '../../lib/store'
import { useTema } from '../../lib/tema'
import { useMensaje } from '../../lib/useMensaje'

type Edicion = 'nuevo' | { id: string } | null

/** Las cuotas de las deudas a entidades activas se ven aquí, informativas — se
 *  administran desde Deudas, no se editan ni se borran desde Movimientos. */
function FilaDeuda({ nombre, monto, fechaVencimiento }: { nombre: string; monto: number; fechaVencimiento?: string }) {
  const { c, t } = useTema()
  const enMora = estaEnMora(fechaVencimiento, fechaISO(new Date()))
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: space[3],
        borderBottomWidth: 1,
        borderBottomColor: c.borde,
        gap: space[3],
      }}
    >
      <Ionicons name="card-outline" size={18} color={enMora ? c.negativo : c.texto3} />
      <View style={{ flex: 1 }}>
        <Text style={[t.cuerpoMed, { color: c.texto }]}>{nombre}</Text>
        <Text style={[t.apoyo, { color: enMora ? c.negativo : c.texto3 }]}>
          {enMora ? `En mora desde el ${fechaVencimiento}` : `Vence el ${fechaVencimiento}`} · se paga desde Deudas
        </Text>
      </View>
      <Text style={[t.cuerpoMed, { color: enMora ? c.negativo : c.texto3 }]}>-{formatoCOP(monto)}</Text>
    </View>
  )
}

export function SeccionEgresosFijos() {
  const { egresosFijos, deudasEntidad, agregarEgresoFijo, editarEgresoFijo, borrarEgresoFijo } = useEstado()
  const { c, t } = useTema()

  const [edicion, setEdicion] = useState<Edicion>(null)
  const [nombre, setNombre] = useState('')
  const [monto, setMonto] = useState(0)
  const [frecuencia, setFrecuencia] = useState<EgresoFijo['frecuencia']>('mensual')
  const [categoriaId, setCategoriaId] = useState('otro')
  const [tieneDiaPago, setTieneDiaPago] = useState(false)
  const [diaPago, setDiaPago] = useState(5)
  const [repartirQuincena, setRepartirQuincena] = useState(false)
  const [primeraQuincena, setPrimeraQuincena] = useState(0)
  const { mensaje, error, exito, limpiar: limpiarMensaje } = useMensaje()

  const deudasConPlan = useMemo(() => deudasEntidad.filter((d) => d.plan && d.saldoActual > 0), [deudasEntidad])

  function limpiarCampos() {
    setEdicion(null)
    setNombre('')
    setMonto(0)
    setFrecuencia('mensual')
    setCategoriaId('otro')
    setTieneDiaPago(false)
    setDiaPago(5)
    setRepartirQuincena(false)
    setPrimeraQuincena(0)
  }

  function cancelar() {
    limpiarCampos()
    limpiarMensaje()
  }

  function abrirEdicion(e: EgresoFijo) {
    limpiarMensaje()
    setEdicion({ id: e.id })
    setNombre(e.nombre)
    setMonto(e.monto)
    setFrecuencia(e.frecuencia)
    setCategoriaId(e.categoriaId ?? 'otro')
    setTieneDiaPago(e.diaPago !== undefined)
    setDiaPago(e.diaPago ?? 5)
    setRepartirQuincena(e.primeraQuincena !== undefined)
    setPrimeraQuincena(e.primeraQuincena ?? 0)
  }

  function guardar() {
    if (monto <= 0) {
      error('Falta el monto.')
      return
    }
    const datos = {
      nombre: nombre.trim() || 'Gasto fijo',
      monto,
      frecuencia,
      categoriaId,
      diaPago: frecuencia === 'mensual' && tieneDiaPago ? diaPago : undefined,
      primeraQuincena: frecuencia === 'mensual' && repartirQuincena ? Math.min(primeraQuincena, monto) : undefined,
    }
    if (edicion && edicion !== 'nuevo') editarEgresoFijo(edicion.id, datos)
    else agregarEgresoFijo(datos)
    limpiarCampos()
    exito('Egreso fijo guardado.')
  }

  return (
    <SeccionColapsable titulo="Egresos fijos">
      <Tarjeta>
        {egresosFijos.length === 0 && deudasConPlan.length === 0 && (
          <Text style={[t.apoyo, { color: c.texto3 }]}>Nada anotado todavía.</Text>
        )}
        {egresosFijos.map((e) => {
          const cat = categoriaPorId(e.categoriaId)
          return (
            <FilaMonto
              key={e.id}
              titulo={e.nombre}
              subtitulo={`${cat.nombre} · ${e.frecuencia === 'quincenal' ? 'cada quincena' : 'mensual'}`}
              icono={cat.icono}
              monto={e.monto}
              positivo={false}
              onPress={() => abrirEdicion(e)}
              onBorrar={() => confirmarBorrar(e.nombre, () => borrarEgresoFijo(e.id))}
            />
          )
        })}
        {deudasConPlan.map((d) => (
          <FilaDeuda
            key={d.id}
            nombre={d.entidad}
            monto={Math.min(d.plan!.valorCuota, d.saldoActual)}
            fechaVencimiento={d.fechaVencimiento}
          />
        ))}

        {edicion !== null ? (
          <View style={{ marginTop: space[3], gap: space[4] }}>
            <CampoTexto value={nombre} onChangeText={setNombre} placeholder="Nombre (arriendo, servicios, mercado...)" />
            <CampoDinero pesos={monto} onCambio={setMonto} autoFocus />

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              {CATEGORIAS_EGRESO.map((cat) => {
                const activa = categoriaId === cat.id
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategoriaId(cat.id)}
                    accessibilityLabel={cat.nombre}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space[1],
                      paddingVertical: space[2],
                      paddingHorizontal: space[3],
                      borderRadius: radius.pill,
                      borderWidth: 1.5,
                      borderColor: activa ? c.primario : c.borde,
                      backgroundColor: activa ? c.primarioSuave : 'transparent',
                    }}
                  >
                    <Ionicons name={cat.icono} size={16} color={activa ? c.primario : c.texto3} />
                    <Text style={[t.apoyo, { color: activa ? c.primario : c.texto2 }]}>{cat.nombre}</Text>
                  </Pressable>
                )
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: space[3] }}>
              <View style={{ flex: 1 }}>
                <BotonSecundario
                  texto={frecuencia === 'mensual' ? '✓ Mensual' : 'Mensual'}
                  icono="calendar-outline"
                  onPress={() => setFrecuencia('mensual')}
                />
              </View>
              <View style={{ flex: 1 }}>
                <BotonSecundario
                  texto={frecuencia === 'quincenal' ? '✓ Quincenal' : 'Quincenal'}
                  icono="calendar-outline"
                  onPress={() => setFrecuencia('quincenal')}
                />
              </View>
            </View>

            {frecuencia === 'mensual' && (
              <>
                <BotonSecundario
                  texto={tieneDiaPago ? '✓ Tiene día de pago fijo' : 'Tiene día de pago fijo'}
                  icono={tieneDiaPago ? 'checkbox-outline' : 'square-outline'}
                  onPress={() => setTieneDiaPago((v) => !v)}
                />
                {tieneDiaPago && (
                  <SelectorNumero
                    titulo="Día de pago"
                    descripcion="Antes de esa fecha, se ve informativo — no resta del balance real."
                    valor={diaPago}
                    onCambio={setDiaPago}
                    min={1}
                    max={31}
                  />
                )}

                <BotonSecundario
                  texto={repartirQuincena ? '✓ Repartir entre quincenas' : 'Repartir entre quincenas'}
                  icono={repartirQuincena ? 'checkbox-outline' : 'square-outline'}
                  onPress={() => setRepartirQuincena((v) => !v)}
                />
                {repartirQuincena && (
                  <View style={{ gap: space[2] }}>
                    <Text style={[t.apoyo, { color: c.texto3 }]}>Cuánto apartar en la primera quincena</Text>
                    <CampoDinero pesos={primeraQuincena} onCambio={(v) => setPrimeraQuincena(Math.min(v, monto))} />
                    <Text style={[t.apoyo, { color: c.texto3 }]}>
                      Segunda quincena: {formatoCOP(Math.max(0, monto - primeraQuincena))}
                    </Text>
                  </View>
                )}
              </>
            )}

            <TextoMensaje mensaje={mensaje} />
            <FilaAccionesFormulario onCancelar={cancelar} onGuardar={guardar} />
          </View>
        ) : (
          <>
            <Agregar
              texto="Agregar egreso fijo"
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
