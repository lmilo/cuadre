import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Agregar, BotonSecundario, CampoDinero, CampoTexto, FilaAccionesFormulario, FilaMonto, Rotulo, Tarjeta } from '../../components/ui'
import { CATEGORIAS_EGRESO, categoriaPorId } from '../../constants/categorias'
import { radius, space } from '../../constants/tokens'
import { EgresoFijo, useEstado } from '../../lib/store'
import { useTema } from '../../lib/tema'

type Edicion = 'nuevo' | { id: string } | null

export function SeccionEgresosFijos() {
  const { egresosFijos, agregarEgresoFijo, editarEgresoFijo, borrarEgresoFijo } = useEstado()
  const { c, t } = useTema()

  const [edicion, setEdicion] = useState<Edicion>(null)
  const [nombre, setNombre] = useState('')
  const [monto, setMonto] = useState(0)
  const [frecuencia, setFrecuencia] = useState<EgresoFijo['frecuencia']>('mensual')
  const [categoriaId, setCategoriaId] = useState('otro')

  function limpiar() {
    setEdicion(null)
    setNombre('')
    setMonto(0)
    setFrecuencia('mensual')
    setCategoriaId('otro')
  }

  function abrirEdicion(e: EgresoFijo) {
    setEdicion({ id: e.id })
    setNombre(e.nombre)
    setMonto(e.monto)
    setFrecuencia(e.frecuencia)
    setCategoriaId(e.categoriaId ?? 'otro')
  }

  function guardar() {
    if (monto <= 0) return
    const datos = { nombre: nombre.trim() || 'Gasto fijo', monto, frecuencia, categoriaId }
    if (edicion && edicion !== 'nuevo') editarEgresoFijo(edicion.id, datos)
    else agregarEgresoFijo(datos)
    limpiar()
  }

  return (
    <>
      <View style={{ marginTop: space[6] }}>
        <Rotulo>Egresos fijos</Rotulo>
      </View>
      <Tarjeta style={{ marginTop: space[2] }}>
        {egresosFijos.length === 0 && <Text style={[t.apoyo, { color: c.texto3 }]}>Nada anotado todavía.</Text>}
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
              onBorrar={() => borrarEgresoFijo(e.id)}
            />
          )
        })}

        {edicion !== null ? (
          <View style={{ marginTop: space[3], gap: space[3] }}>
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

            <FilaAccionesFormulario onCancelar={limpiar} onGuardar={guardar} />
          </View>
        ) : (
          <Agregar texto="Agregar egreso fijo" onPress={() => setEdicion('nuevo')} />
        )}
      </Tarjeta>
    </>
  )
}
