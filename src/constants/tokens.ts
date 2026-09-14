/**
 * Tokens del sistema de diseño — dirección "cercano y cálido" (ver `_branding/`).
 *
 * Azul como color de marca (botones, tabs activos, acentos) sobre neutros cálidos
 * (hueso, no gris frío). El verde/rojo semántico (positivo/negativo) es intocable:
 * significa "a favor / en contra" en toda la app, nunca decoración de marca.
 */

import type { TextStyle } from 'react-native'

export const light = {
  fondo: '#FAF7F2',
  tarjeta: '#FFFFFF',
  tarjetaAlt: '#F1ECE3',

  texto: '#211C16',
  texto2: '#5B534A',
  texto3: '#8A8074',
  borde: '#E6DFD3',
  bordeFuerte: '#CBC0AF',

  primario: '#3D6FE0',
  primarioOsc: '#2C52B0',
  primarioClaro: '#6E93EA',
  primarioSuave: '#E7EDFC',

  // Lectura económica: verde = a favor, rojo = en contra. No decorativo.
  positivo: '#166534',
  positivoFill: '#2F8F55',
  positivoSuave: '#E3F2E8',

  negativo: '#B3261E',
  negativoFill: '#DC3831',
  negativoSuave: '#FAE4E2',

  sobreOscuro: '#FFFFFF',
  sobreClaro: '#211C16',
  foco: '#3D6FE0',
} as const

/** Los valores son `string` y no literales: si no, el tema oscuro exigiría los mismos hex. */
export type Paleta = { readonly [K in keyof typeof light]: string }

export const dark: Paleta = {
  fondo: '#18140F',
  tarjeta: '#221C15',
  tarjetaAlt: '#2B241B',

  texto: '#F3EEE6',
  texto2: '#C9BFB1',
  texto3: '#9C9182',
  borde: '#3A332A',
  bordeFuerte: '#4E4636',

  primario: '#7DA1F2',
  primarioOsc: '#3D6FE0',
  primarioClaro: '#A9C1F6',
  primarioSuave: '#22314F',

  positivo: '#4ADE80',
  positivoFill: '#2F8F55',
  positivoSuave: '#16301F',

  negativo: '#F2867E',
  negativoFill: '#B3261E',
  negativoSuave: '#33201D',

  sobreOscuro: '#FFFFFF',
  sobreClaro: '#18140F',
  foco: '#7DA1F2',
}

export const space = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 28, 8: 32, 10: 40, 12: 48, 16: 64 } as const

export const radius = { sm: 10, md: 16, lg: 16, pill: 999 } as const

/**
 * Fuente del sistema (sin custom hasta la fase de branding): `fontWeight` en vez de
 * `fontFamily`, que es lo que aplica cuando no hay una tipografía cargada.
 */
export const type = {
  plataXL: { fontWeight: '800', fontSize: 40, lineHeight: 46, letterSpacing: -0.8 } as const,
  plataL: { fontWeight: '700', fontSize: 27, lineHeight: 33, letterSpacing: -0.4 } as const,
  plataM: { fontWeight: '700', fontSize: 19, lineHeight: 25, letterSpacing: -0.2 } as const,
  titulo: { fontWeight: '700', fontSize: 23, lineHeight: 29 } as const,
  subtitulo: { fontWeight: '600', fontSize: 17, lineHeight: 23 } as const,
  boton: { fontWeight: '700', fontSize: 17, lineHeight: 23 } as const,
  cuerpo: { fontWeight: '400', fontSize: 16, lineHeight: 24 } as const,
  cuerpoMed: { fontWeight: '500', fontSize: 16, lineHeight: 24 } as const,
  apoyo: { fontWeight: '400', fontSize: 14, lineHeight: 21 } as const,
  apoyoMed: { fontWeight: '500', fontSize: 14, lineHeight: 21 } as const,
  rotulo: { fontWeight: '600', fontSize: 12, lineHeight: 16, letterSpacing: 1.1 } as const,
  etiqueta: { fontWeight: '700', fontSize: 13, lineHeight: 18 } as const,
} as const

type EstiloTipo = {
  readonly fontWeight: TextStyle['fontWeight']
  readonly fontSize: number
  readonly lineHeight: number
  readonly letterSpacing?: number
}
export type Tipografia = { readonly [K in keyof typeof type]: EstiloTipo }

export const sombra = {
  tarjeta: {
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  boton: {
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
} as const

export const toque = { min: 52, boton: 74, tab: 68 } as const
export type Toque = { readonly min: number; readonly boton: number; readonly tab: number }

/** Curvas ease-out: la UI debe salir rápido y frenar suave. Nunca ease-in. */
export const motion = {
  rapido: 140,
  normal: 220,
  lento: 340,
  salida: [0.16, 1, 0.3, 1] as const,
  presion: 0.97,
} as const
