export function fechaISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Clave de mes YYYY-MM, usada como llave de `respaldos` y para agrupar movimientos. */
export function mesISO(d: Date): string {
  return fechaISO(d).slice(0, 7)
}

export function ultimosNMeses(n: number): string[] {
  const meses: string[] = []
  const cursor = new Date()
  cursor.setDate(1)
  for (let i = 0; i < n; i++) {
    meses.push(mesISO(cursor))
    cursor.setMonth(cursor.getMonth() - 1)
  }
  return meses.reverse()
}

const NOMBRES_MES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
]

export function nombreMesCorto(mesIso: string): string {
  const [, m] = mesIso.split('-')
  return NOMBRES_MES[Number(m) - 1]
}
