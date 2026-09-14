/** Separador de miles: 3.000.000 en vez de 3000000. Siete dígitos seguidos son ilegibles. */
export function conPuntos(n: number): string {
  const signo = n < 0 ? '-' : ''
  return signo + String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function formatoCOP(pesos: number): string {
  return `$ ${conPuntos(pesos)}`
}
