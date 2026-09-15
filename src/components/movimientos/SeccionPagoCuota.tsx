import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { CampoDinero, FilaAccionesFormulario, SeccionColapsable, Tarjeta, TextoMensaje } from '../../components/ui'
import { radius, space } from '../../constants/tokens'
import { estaEnMora } from '../../lib/calculos'
import { fechaISO } from '../../lib/fecha'
import { formatoCOP } from '../../lib/formato'
import { useEstado } from '../../lib/store'
import { useMensaje } from '../../lib/useMensaje'
import { useTema } from '../../lib/tema'

/**
 * Registrar el pago de una cuota desde Movimientos, sin tener que ir a Deudas.
 * Solo aplica a deudas a entidades con plan de cuotas — las deudas con personas
 * se siguen abonando desde la pantalla Deudas. El monto es ajustable (una cuota
 * atrasada puede salir más cara por mora) y pide confirmar antes de aplicarse:
 * no hay forma de deshacer un pago ya registrado.
 */
export function SeccionPagoCuota() {
  const { deudasEntidad, pagarCuotaDeudaEntidad } = useEstado()
  const { c, t } = useTema()
  const [seleccionada, setSeleccionada] = useState<string | null>(null)
  const [monto, setMonto] = useState(0)
  const { mensaje, error, exito, limpiar: limpiarMensaje } = useMensaje()

  const conPlan = useMemo(() => deudasEntidad.filter((d) => d.plan && d.saldoActual > 0), [deudasEntidad])
  const deuda = conPlan.find((d) => d.id === seleccionada)

  if (conPlan.length === 0) return null

  function seleccionar(d: (typeof conPlan)[number]) {
    limpiarMensaje()
    if (seleccionada === d.id) {
      setSeleccionada(null)
      return
    }
    setSeleccionada(d.id)
    setMonto(Math.min(d.plan!.valorCuota, d.saldoActual))
  }

  return (
    <SeccionColapsable titulo="Pagar cuota">
      <Tarjeta>
        <View style={{ gap: space[2] }}>
          {conPlan.map((d) => {
            const activa = seleccionada === d.id
            const cuotaReal = Math.min(d.plan!.valorCuota, d.saldoActual)
            const enMora = estaEnMora(d.fechaVencimiento, fechaISO(new Date()))
            return (
              <Pressable
                key={d.id}
                onPress={() => seleccionar(d)}
                style={{
                  padding: space[3],
                  borderRadius: radius.sm,
                  borderWidth: 1.5,
                  borderColor: activa ? c.primario : c.borde,
                  backgroundColor: activa ? c.primarioSuave : 'transparent',
                }}
              >
                <Text style={[t.cuerpoMed, { color: c.texto }]}>{d.entidad}</Text>
                <Text style={[t.apoyo, { color: enMora ? c.negativo : c.texto3 }]}>
                  Cuota {d.plan!.cuotaActual} de {d.plan!.numeroCuotas} · {formatoCOP(cuotaReal)}
                  {enMora ? ' · en mora' : ''}
                </Text>
              </Pressable>
            )
          })}

          {deuda && (
            <View style={{ marginTop: space[2], gap: space[3] }}>
              <Text style={[t.apoyo, { color: c.texto3 }]}>
                Ajusta el valor si quedó mora o algún cargo extra.
              </Text>
              <CampoDinero pesos={monto} onCambio={(v) => setMonto(Math.min(v, deuda.saldoActual))} />
              <TextoMensaje mensaje={mensaje} />
              <FilaAccionesFormulario
                textoGuardar="Confirmar pago"
                onCancelar={() => {
                  setSeleccionada(null)
                  limpiarMensaje()
                }}
                onGuardar={() => {
                  if (monto <= 0) {
                    error('Falta el monto.')
                    return
                  }
                  pagarCuotaDeudaEntidad(deuda.id, monto, fechaISO(new Date()))
                  setSeleccionada(null)
                  exito('Cuota pagada.')
                }}
              />
            </View>
          )}
          {!deuda && <TextoMensaje mensaje={mensaje} />}
        </View>
      </Tarjeta>
    </SeccionColapsable>
  )
}
