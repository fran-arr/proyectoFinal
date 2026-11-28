// Módulos de la aplicación: se usan en el menú lateral, en el panel de inicio y en las rutas.
export const MODULOS = [
  {
    id: 'personas',
    ruta: '/personas',
    label: 'Personas',
    icono: 'users',
    descripcion: 'Registro de visitas, miembros y su etapa.',
  },
  {
    id: 'seguimientos',
    ruta: '/seguimientos',
    label: 'Seguimientos',
    icono: 'message',
    descripcion: 'Contactos pastorales y su resultado.',
  },
  {
    id: 'grupos',
    ruta: '/grupos',
    label: 'Grupos',
    icono: 'layers',
    descripcion: 'Células, redes y ministerios.',
  },
  {
    id: 'familias',
    ruta: '/familias',
    label: 'Familias',
    icono: 'heart',
    descripcion: 'Núcleos familiares y parentescos.',
  },
  {
    id: 'reuniones',
    ruta: '/reuniones',
    label: 'Reuniones',
    icono: 'clipboard',
    descripcion: 'Servicios, eventos y asistencia.',
  },
  {
    id: 'calendario',
    ruta: '/calendario',
    label: 'Calendario',
    icono: 'calendar',
    descripcion: 'Vista mensual de reuniones y eventos.',
    paraMiembros: true,
  },
  {
    id: 'usuarios',
    ruta: '/usuarios',
    label: 'Usuarios y Roles',
    icono: 'shield',
    descripcion: 'Cuentas de acceso y permisos.',
    soloAdmin: true,
  },
]

// "Equipo" = cualquier rol con acceso a los datos de la iglesia (admin, pastor, líder...).
// Un miembro, o una cuenta sin rol, NO es equipo.
export function esEquipo(rol) {
  return Boolean(rol) && rol !== 'miembro'
}

// Módulos según el rol:
//  - admin:      todos
//  - equipo:     todos menos los "soloAdmin"
//  - miembro:    solo los marcados "paraMiembros" (calendario)
export function modulosVisibles(rol) {
  if (rol === 'admin') return MODULOS
  if (!esEquipo(rol)) return MODULOS.filter((m) => m.paraMiembros)
  return MODULOS.filter((m) => !m.soloAdmin)
}
