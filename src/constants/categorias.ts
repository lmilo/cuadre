import type { Ionicons } from '@expo/vector-icons'

export type Categoria = {
  id: string
  nombre: string
  icono: keyof typeof Ionicons.glyphMap
}

export const CATEGORIAS_EGRESO: Categoria[] = [
  { id: 'vivienda', nombre: 'Vivienda', icono: 'home-outline' },
  { id: 'servicios', nombre: 'Servicios', icono: 'flash-outline' },
  { id: 'mercado', nombre: 'Mercado', icono: 'cart-outline' },
  { id: 'transporte', nombre: 'Transporte', icono: 'car-outline' },
  { id: 'salud', nombre: 'Salud', icono: 'medkit-outline' },
  { id: 'entretenimiento', nombre: 'Entretenimiento', icono: 'film-outline' },
  { id: 'educacion', nombre: 'Educación', icono: 'school-outline' },
  { id: 'ahorro', nombre: 'Ahorro', icono: 'wallet-outline' },
  { id: 'otro', nombre: 'Otro', icono: 'ellipsis-horizontal-outline' },
]

export function categoriaPorId(id: string | undefined): Categoria {
  return CATEGORIAS_EGRESO.find((c) => c.id === id) ?? CATEGORIAS_EGRESO[CATEGORIAS_EGRESO.length - 1]
}
