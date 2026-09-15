import { Ionicons } from '@expo/vector-icons'
import { ReactNode, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { radius, sombra, space } from '../constants/tokens'
import { conPuntos, formatoCOP } from '../lib/formato'
import { Mensaje } from '../lib/useMensaje'
import { useTema } from '../lib/tema'
import { Presionable } from './Presionable'

export function Pantalla({
  children,
  titulo,
  subtitulo,
  accion,
}: {
  children: ReactNode
  titulo?: string
  subtitulo?: string
  accion?: ReactNode
}) {
  const { c, t } = useTema()
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fondo }} edges={['top']}>
      {/* Sin esto, el teclado tapaba el formulario en vez de empujarlo hacia arriba. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space[5], paddingBottom: space[12] }}
      >
        {(titulo || accion) && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: space[5],
            }}
          >
            <View style={{ flex: 1 }}>
              {titulo && <Text style={[t.titulo, { color: c.texto }]}>{titulo}</Text>}
              {subtitulo && <Text style={[t.apoyo, { color: c.texto2, marginTop: 2 }]}>{subtitulo}</Text>}
            </View>
            {accion}
          </View>
        )}
        {children}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

/** La elevación la da el borde de un pelo, no un desenfoque grande. */
export function Tarjeta({
  children,
  style,
  onPress,
  color,
  sinBorde,
}: {
  children: ReactNode
  style?: ViewStyle
  onPress?: () => void
  color?: string
  sinBorde?: boolean
}) {
  const { c } = useTema()

  const base: ViewStyle = {
    backgroundColor: color ?? c.tarjeta,
    borderRadius: radius.md,
    borderWidth: sinBorde ? 0 : 1,
    borderColor: c.borde,
    padding: space[5],
    ...sombra.tarjeta,
  }

  if (!onPress) return <View style={[base, style]}>{children}</View>

  return (
    <Presionable onPress={onPress} style={[base, style ?? {}]}>
      {children}
    </Presionable>
  )
}

export function BotonGrande({
  texto,
  icono,
  onPress,
  color,
  colorTexto,
  disabled,
}: {
  texto: string
  icono: keyof typeof Ionicons.glyphMap
  onPress: () => void
  color?: string
  colorTexto?: string
  /** Deshabilita DE VERDAD, no solo lo pinta gris. */
  disabled?: boolean
}) {
  const { c, t, tq } = useTema()

  return (
    <Presionable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={texto}
      style={{
        backgroundColor: disabled ? c.texto3 : (color ?? c.primario),
        opacity: disabled ? 0.6 : 1,
        minHeight: tq.boton,
        borderRadius: radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: space[5],
        paddingHorizontal: space[6],
        flexDirection: 'row',
        gap: space[3],
        ...(disabled ? {} : sombra.boton),
      }}
    >
      <Ionicons name={icono} size={24} color={colorTexto ?? c.sobreOscuro} />
      <Text style={[t.boton, { color: colorTexto ?? c.sobreOscuro }]}>{texto}</Text>
    </Presionable>
  )
}

export function BotonSecundario({
  texto,
  icono,
  onPress,
}: {
  texto: string
  icono: keyof typeof Ionicons.glyphMap
  onPress: () => void
}) {
  const { c, t, tq } = useTema()

  return (
    <Presionable
      onPress={onPress}
      accessibilityLabel={texto}
      style={{
        borderWidth: 1.5,
        borderColor: c.bordeFuerte,
        minHeight: tq.min,
        borderRadius: radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: space[2],
        paddingVertical: space[4],
        paddingHorizontal: space[5],
      }}
    >
      <Ionicons name={icono} size={20} color={c.primario} />
      <Text style={[t.cuerpoMed, { color: c.primario }]}>{texto}</Text>
    </Presionable>
  )
}

export function Insignia({
  icono,
  fondo,
  color,
  tamano = 46,
}: {
  icono: keyof typeof Ionicons.glyphMap
  fondo: string
  color: string
  tamano?: number
}) {
  return (
    <View
      style={{
        width: tamano,
        height: tamano,
        borderRadius: radius.sm,
        backgroundColor: fondo,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icono} size={tamano * 0.48} color={color} />
    </View>
  )
}

/** Rótulo en versalitas: el único lugar de la app con tracking positivo amplio. */
export function Rotulo({ children, color }: { children: ReactNode; color?: string }) {
  const { c, t } = useTema()
  return <Text style={[t.rotulo, { color: color ?? c.texto3, textTransform: 'uppercase' }]}>{children}</Text>
}

/** Encabezado tocable que expande/colapsa su contenido — para no hacer scroll eterno en pantallas con muchas secciones. */
export function SeccionColapsable({
  titulo,
  children,
  abiertaPorDefecto = true,
  marginTop = space[6],
}: {
  titulo: string
  children: ReactNode
  abiertaPorDefecto?: boolean
  marginTop?: number
}) {
  const { c } = useTema()
  const [abierta, setAbierta] = useState(abiertaPorDefecto)
  return (
    <View style={{ marginTop }}>
      <Pressable
        onPress={() => setAbierta((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`${titulo}, ${abierta ? 'contraer' : 'expandir'}`}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: 32,
        }}
      >
        <Rotulo>{titulo}</Rotulo>
        <Ionicons name={abierta ? 'chevron-up' : 'chevron-down'} size={16} color={c.texto3} />
      </Pressable>
      {abierta && <View style={{ marginTop: space[2] }}>{children}</View>}
    </View>
  )
}

export function Etiqueta({ texto, color, fondo }: { texto: string; color: string; fondo: string }) {
  const { t } = useTema()
  return (
    <View
      style={{
        backgroundColor: fondo,
        paddingHorizontal: space[3],
        paddingVertical: 3,
        borderRadius: radius.sm,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={[t.etiqueta, { color }]}>{texto}</Text>
    </View>
  )
}

/** Fila de un movimiento (ingreso/egreso fijo, ingreso extra): monto, detalle y borrar. Tocarla abre edición si se da `onPress`. */
export function FilaMonto({
  titulo,
  subtitulo,
  icono,
  monto,
  positivo,
  /** Todavía no cuenta para el balance del mes (ej. salario cuyo día de pago no ha llegado). */
  atenuado,
  onPress,
  onBorrar,
}: {
  titulo: string
  subtitulo?: string
  icono?: keyof typeof Ionicons.glyphMap
  monto: number
  positivo: boolean
  atenuado?: boolean
  onPress?: () => void
  onBorrar: () => void
}) {
  const { c, t } = useTema()
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityLabel={onPress ? `Editar ${titulo}` : undefined}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: space[3],
          borderBottomWidth: 1,
          borderBottomColor: c.borde,
          gap: space[3],
          opacity: atenuado ? 0.6 : 1,
        }}
      >
        {icono ? <Ionicons name={icono} size={18} color={c.texto3} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={[t.cuerpoMed, { color: c.texto }]}>{titulo}</Text>
          {subtitulo ? <Text style={[t.apoyo, { color: c.texto3 }]}>{subtitulo}</Text> : null}
        </View>
        <Text style={[t.cuerpoMed, { color: atenuado ? c.texto3 : positivo ? c.positivo : c.negativo }]}>
          {positivo ? '+' : '-'}
          {formatoCOP(monto)}
        </Text>
        <Pressable onPress={onBorrar} hitSlop={8} accessibilityLabel={`Borrar ${titulo}`}>
          <Ionicons name="close" size={18} color={c.texto3} />
        </Pressable>
      </View>
    </Pressable>
  )
}

/** Contador +/- para un número pequeño (día del mes, número de cuotas, cuota actual). */
export function SelectorNumero({
  valor,
  onCambio,
  min = 1,
  max = 99,
  titulo,
  descripcion,
}: {
  valor: number
  onCambio: (v: number) => void
  min?: number
  max?: number
  titulo: string
  descripcion?: string
}) {
  const { c, t } = useTema()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flex: 1 }}>
        <Text style={[t.cuerpoMed, { color: c.texto }]}>{titulo}</Text>
        {descripcion ? <Text style={[t.apoyo, { color: c.texto3 }]}>{descripcion}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
        <Pressable
          onPress={() => onCambio(Math.max(min, valor - 1))}
          hitSlop={8}
          accessibilityLabel={`${titulo}: bajar`}
        >
          <Ionicons name="remove-circle-outline" size={26} color={c.primario} />
        </Pressable>
        <Text style={[t.cuerpoMed, { color: c.texto, minWidth: 28, textAlign: 'center' }]}>{valor}</Text>
        <Pressable
          onPress={() => onCambio(Math.min(max, valor + 1))}
          hitSlop={8}
          accessibilityLabel={`${titulo}: subir`}
        >
          <Ionicons name="add-circle-outline" size={26} color={c.primario} />
        </Pressable>
      </View>
    </View>
  )
}

/** Texto de error (rojo) o éxito (verde) al pie de un formulario inline. Ver `useMensaje`. */
export function TextoMensaje({ mensaje }: { mensaje: Mensaje }) {
  const { c, t } = useTema()
  if (!mensaje) return null
  return (
    <Text style={[t.apoyoMed, { color: mensaje.tipo === 'error' ? c.negativo : c.positivo }]}>
      {mensaje.tipo === 'error' ? '⚠ ' : '✓ '}
      {mensaje.texto}
    </Text>
  )
}

/** Par Cancelar/Guardar al pie de cualquier formulario inline. */
export function FilaAccionesFormulario({
  onCancelar,
  onGuardar,
  textoGuardar = 'Guardar',
}: {
  onCancelar: () => void
  onGuardar: () => void
  textoGuardar?: string
}) {
  return (
    <View style={{ flexDirection: 'row', gap: space[3] }}>
      <View style={{ flex: 1 }}>
        <BotonSecundario texto="Cancelar" icono="close" onPress={onCancelar} />
      </View>
      <View style={{ flex: 1 }}>
        <BotonSecundario texto={textoGuardar} icono="checkmark" onPress={onGuardar} />
      </View>
    </View>
  )
}

/** Enlace para abrir un formulario inline: "+ Agregar X". */
export function Agregar({ texto, onPress }: { texto: string; onPress: () => void }) {
  const { c, t } = useTema()
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={texto}
      style={{ marginTop: space[3], flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 32 }}
    >
      <Ionicons name="add-circle-outline" size={20} color={c.primario} />
      <Text style={[t.cuerpoMed, { color: c.primario }]}>{texto}</Text>
    </Pressable>
  )
}

export function Separador() {
  const { c } = useTema()
  return <View style={{ height: 1, backgroundColor: c.borde, marginVertical: space[4] }} />
}

export function CampoTexto({
  value,
  onChangeText,
  placeholder,
  autoFocus,
}: {
  value: string
  onChangeText: (v: string) => void
  placeholder: string
  autoFocus?: boolean
}) {
  const { c, t, tq } = useTema()
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={c.texto3}
      autoFocus={autoFocus}
      style={[
        t.cuerpo,
        {
          color: c.texto,
          backgroundColor: c.tarjetaAlt,
          borderWidth: 1.5,
          borderColor: c.borde,
          borderRadius: radius.sm,
          paddingHorizontal: space[4],
          minHeight: tq.min,
        },
      ]}
    />
  )
}

/**
 * Campo de dinero con separador de miles mientras se escribe: 3.000.000 en vez de
 * 3000000. Siete dígitos seguidos son ilegibles, y de este dato sale todo lo demás.
 */
export function CampoDinero({
  pesos,
  onCambio,
  placeholder = '0',
  autoFocus,
  invalido,
}: {
  pesos: number
  onCambio: (pesos: number) => void
  placeholder?: string
  autoFocus?: boolean
  invalido?: boolean
}) {
  const { c, t, tq } = useTema()

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
      <Text style={[t.plataM, { color: c.texto3 }]}>$</Text>
      <TextInput
        value={pesos > 0 ? conPuntos(pesos) : ''}
        onChangeText={(v) => {
          const digitos = v.replace(/[^0-9]/g, '')
          onCambio(Number(digitos.slice(0, 12)) || 0)
        }}
        keyboardType="numeric"
        placeholder={placeholder}
        placeholderTextColor={c.texto3}
        autoFocus={autoFocus}
        accessibilityLabel="Valor en pesos"
        style={[
          t.plataM,
          {
            flex: 1,
            color: c.texto,
            backgroundColor: c.tarjetaAlt,
            borderWidth: 1.5,
            borderColor: invalido ? c.negativo : c.borde,
            borderRadius: radius.sm,
            paddingHorizontal: space[4],
            minHeight: tq.min,
          },
        ]}
      />
    </View>
  )
}
