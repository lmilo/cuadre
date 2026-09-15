import { Alert } from 'react-native'

/**
 * Confirmación antes de borrar cualquier registro financiero — un toque en un
 * ícono pequeño no puede tener el mismo peso que borrar un ingreso, un egreso o
 * una deuda para siempre, sin deshacer.
 */
export function confirmarBorrar(nombre: string, onConfirmar: () => void) {
  Alert.alert('Borrar', `¿Borrar "${nombre}"? Esto no se puede deshacer.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Borrar', style: 'destructive', onPress: onConfirmar },
  ])
}
