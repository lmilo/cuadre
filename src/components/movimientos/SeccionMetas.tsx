import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { CampoDinero, SeccionColapsable, Tarjeta, TextoMensaje } from '../../components/ui'
import { CATEGORIAS_EGRESO } from '../../constants/categorias'
import { space } from '../../constants/tokens'
import { totalPorCategoria } from '../../lib/calculos'
import { formatoCOP } from '../../lib/formato'
import { useEstado } from '../../lib/store'
import { useMensaje } from '../../lib/useMensaje'
import { useTema } from '../../lib/tema'

function BarraProgreso({ valor, meta }: { valor: number; meta: number }) {
  const { c } = useTema()
  const pct = Math.min(1, meta > 0 ? valor / meta : 0)
  const pasado = valor > meta
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: c.borde, marginTop: space[2], overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${pct * 100}%`, backgroundColor: pasado ? c.negativo : c.primario }} />
    </View>
  )
}

export function SeccionMetas() {
  const { egresosFijos, metasCategoria, guardarMetaCategoria } = useEstado()
  const { c, t } = useTema()

  const [metaEnEdicion, setMetaEnEdicion] = useState<string | null>(null)
  const [metaTemp, setMetaTemp] = useState(0)
  const [categoriaMensaje, setCategoriaMensaje] = useState<string | null>(null)
  const { mensaje, error, exito, limpiar: limpiarMensaje } = useMensaje()

  const totalesCategoria = useMemo(() => totalPorCategoria(egresosFijos), [egresosFijos])
  const categoriasUsadas = useMemo(
    () => CATEGORIAS_EGRESO.filter((cat) => (totalesCategoria[cat.id] ?? 0) > 0),
    [totalesCategoria]
  )

  if (categoriasUsadas.length === 0) return null

  return (
    <SeccionColapsable titulo="Metas por categoría">
      <Tarjeta>
        {categoriasUsadas.map((cat, i) => {
          const gastado = totalesCategoria[cat.id] ?? 0
          const meta = metasCategoria[cat.id]
          return (
            <View key={cat.id} style={{ marginTop: i === 0 ? 0 : space[5] }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
                  <Ionicons name={cat.icono} size={16} color={c.texto2} />
                  <Text style={[t.cuerpoMed, { color: c.texto }]}>{cat.nombre}</Text>
                </View>
                <Text style={[t.apoyo, { color: c.texto2 }]}>
                  {formatoCOP(gastado)}
                  {meta ? ` / ${formatoCOP(meta)}` : ''}
                </Text>
              </View>

              {meta ? <BarraProgreso valor={gastado} meta={meta} /> : null}

              {metaEnEdicion === cat.id ? (
                <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[2], alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <CampoDinero pesos={metaTemp} onCambio={setMetaTemp} autoFocus />
                  </View>
                  <Pressable
                    onPress={() => {
                      if (metaTemp <= 0) {
                        setCategoriaMensaje(cat.id)
                        error('Pon un monto mayor a cero.')
                        return
                      }
                      guardarMetaCategoria(cat.id, metaTemp)
                      setMetaEnEdicion(null)
                      setCategoriaMensaje(cat.id)
                      exito('Meta guardada.')
                    }}
                    hitSlop={8}
                    accessibilityLabel={`Guardar meta de ${cat.nombre}`}
                  >
                    <Ionicons name="checkmark-circle" size={28} color={c.primario} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={() => {
                    limpiarMensaje()
                    setMetaEnEdicion(cat.id)
                    setMetaTemp(meta ?? 0)
                  }}
                >
                  <Text style={[t.apoyo, { color: c.primario, marginTop: space[2] }]}>
                    {meta ? 'Cambiar meta' : 'Poner meta'}
                  </Text>
                </Pressable>
              )}
              {categoriaMensaje === cat.id && (
                <View style={{ marginTop: space[1] }}>
                  <TextoMensaje mensaje={mensaje} />
                </View>
              )}
            </View>
          )
        })}
      </Tarjeta>
    </SeccionColapsable>
  )
}
