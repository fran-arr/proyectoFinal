// Vista elegida en el login: 'miembro' o 'admin'.
// Se guarda en el navegador para recordarla al recargar la página.
// OJO: esto solo decide QUÉ PANTALLAS se muestran. Los permisos reales los
// da el rol guardado en la base de datos (un miembro nunca obtiene la vista
// de administrador aunque modifique este valor).
const CLAVE = 'gestion-iglesia:vista'

export const VISTAS = {
  miembro: 'miembro',
  admin: 'admin',
}

export function obtenerVista() {
  const valor = localStorage.getItem(CLAVE)
  return valor === VISTAS.miembro || valor === VISTAS.admin ? valor : null
}

export function guardarVista(vista) {
  localStorage.setItem(CLAVE, vista)
}

export function borrarVista() {
  localStorage.removeItem(CLAVE)
}
