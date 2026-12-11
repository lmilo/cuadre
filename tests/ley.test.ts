import { describe, expect, it } from 'vitest'
import {
  AUXILIO_TRANSPORTE_2026,
  PORCENTAJE_PENSION,
  PORCENTAJE_SALUD,
  SMMLV_2026,
  UMBRAL_AUXILIO_TRANSPORTE,
} from '../src/constants/leyColombia'
import { netoSalario } from '../src/lib/calculos'

// Fuentes oficiales: Decreto 1469 de 2025 (SMMLV 2026 = $1.750.905) y
// Decreto 1470 de 2025 (auxilio de transporte 2026 = $249.095).
describe('cifras de ley 2026', () => {
  it('SMMLV y auxilio coinciden con los decretos', () => {
    expect(SMMLV_2026).toBe(1_750_905)
    expect(AUXILIO_TRANSPORTE_2026).toBe(249_095)
  })

  it('salud y pensión son 4 % cada una', () => {
    expect(PORCENTAJE_SALUD).toBe(0.04)
    expect(PORCENTAJE_PENSION).toBe(0.04)
  })

  it('el umbral del auxilio es 2 SMMLV', () => {
    expect(UMBRAL_AUXILIO_TRANSPORTE).toBe(3_501_810)
  })
})

describe('netoSalario en el borde del umbral', () => {
  it('con exactamente 2 SMMLV todavía lleva auxilio', () => {
    expect(netoSalario(UMBRAL_AUXILIO_TRANSPORTE).auxilioTransporte).toBe(AUXILIO_TRANSPORTE_2026)
  })

  it('con 1 peso más pierde el auxilio', () => {
    const r = netoSalario(UMBRAL_AUXILIO_TRANSPORTE + 1)
    expect(r.auxilioTransporte).toBe(0)
    expect(r.salud).toBe(Math.round((UMBRAL_AUXILIO_TRANSPORTE + 1) * 0.04))
  })

  it('el neto siempre es bruto - salud - pensión + auxilio', () => {
    for (const bruto of [0, 500_000, SMMLV_2026, 2_500_000, 3_501_810, 9_999_999]) {
      const r = netoSalario(bruto)
      expect(r.neto).toBe(r.bruto - r.salud - r.pension + r.auxilioTransporte)
    }
  })
})
