import { SeccionEgresosFijos } from '../../components/movimientos/SeccionEgresosFijos'
import { SeccionGastosVariables } from '../../components/movimientos/SeccionGastosVariables'
import { SeccionIngresosExtra } from '../../components/movimientos/SeccionIngresosExtra'
import { SeccionIngresosFijos } from '../../components/movimientos/SeccionIngresosFijos'
import { SeccionMetas } from '../../components/movimientos/SeccionMetas'
import { SeccionPagoCuota } from '../../components/movimientos/SeccionPagoCuota'
import { Pantalla } from '../../components/ui'

export default function Movimientos() {
  return (
    <Pantalla titulo="Movimientos">
      <SeccionIngresosFijos />
      <SeccionEgresosFijos />
      <SeccionMetas />
      <SeccionIngresosExtra />
      <SeccionPagoCuota />
      <SeccionGastosVariables />
    </Pantalla>
  )
}
