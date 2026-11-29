// 'en_seguimiento' -> 'En seguimiento'
export function humanizar(valor) {
  if (!valor) return '—'
  const limpio = String(valor).replaceAll('_', ' ')
  return limpio.charAt(0).toUpperCase() + limpio.slice(1)
}

// 'Juan Pérez' -> 'JP'
export function iniciales(nombre) {
  return String(nombre || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

// Color de etiqueta para cada etapa de una persona (clases de modulo.module.css)
export const COLOR_ETAPA = {
  visita: 'azul',
  en_seguimiento: 'amarillo',
  miembro: 'verde',
  inactivo: 'gris',
}
