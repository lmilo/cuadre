import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { Platform, Pressable, Text, View } from 'react-native'
import { radius, space } from '../constants/tokens'
import { useTema } from '../lib/tema'

function aFechaLocal(iso?: string): Date {
  return iso ? new Date(`${iso}T00:00:00`) : new Date()
}

function aIso(fecha: Date): string {
  const y = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Selector nativo de fecha (ISO `AAAA-MM-DD`). En Android se abre imperativo con
 * `DateTimePickerAndroid.open` — es el patrón que recomienda la propia librería, no
 * hay que dejar el picker montado todo el tiempo. En iOS se usa el modo `compact`,
 * que ya trae su propio botón y hoja nativa.
 */
export function CampoFecha({
  valor,
  onCambio,
  placeholder = 'Elegir fecha (opcional)',
}: {
  valor?: string
  onCambio: (iso: string) => void
  placeholder?: string
}) {
  const { c, t, tq } = useTema()

  const cascaron = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    minHeight: tq.min,
    borderWidth: 1.5,
    borderColor: c.borde,
    borderRadius: radius.sm,
    paddingHorizontal: space[4],
    backgroundColor: c.tarjetaAlt,
  }

  if (Platform.OS === 'android') {
    return (
      <Pressable
        onPress={() =>
          DateTimePickerAndroid.open({
            value: aFechaLocal(valor),
            mode: 'date',
            onChange: (_evento, fecha) => {
              if (fecha) onCambio(aIso(fecha))
            },
          })
        }
        accessibilityLabel={valor ?? placeholder}
        style={cascaron}
      >
        <Text style={[t.cuerpo, { color: valor ? c.texto : c.texto3 }]}>{valor ?? placeholder}</Text>
      </Pressable>
    )
  }

  return (
    <View style={cascaron}>
      <Text style={[t.cuerpo, { color: valor ? c.texto : c.texto3 }]}>{valor ?? placeholder}</Text>
      <DateTimePicker
        value={aFechaLocal(valor)}
        mode="date"
        display="compact"
        onChange={(_evento, fecha) => {
          if (fecha) onCambio(aIso(fecha))
        }}
      />
    </View>
  )
}
