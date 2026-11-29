import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { esEquipo, modulosVisibles } from './config/modulos'
import { VISTAS, borrarVista, guardarVista, obtenerVista } from './config/vista'
import AppLayout from './layouts/AppLayout/AppLayout'
import Inicio from './pages/Inicio/Inicio'
import LoginForm from './components/LoginForm/LoginForm'
import PersonasTab from './components/PersonasTab'
import SeguimientosTab from './components/SeguimientosTab'
import GruposTab from './components/GruposTab'
import FamiliasTab from './components/FamiliasTab'
import ReunionesTab from './components/ReunionesTab'
import UsuariosTab from './components/UsuariosTab'
import CalendarioTab from './components/CalendarioTab'
import Perfil from './pages/Perfil/Perfil'
import RestablecerClave from './pages/RestablecerClave/RestablecerClave'
import LandingPage from './components/LandingPage/LandingPage'

export default function App() {
  const [session, setSession] = useState(null)
  const [perfilUsuario, setPerfilUsuario] = useState(null)
  const [cargandoAuth, setCargandoAuth] = useState(true)
  const [perfilListo, setPerfilListo] = useState(false)
  // Rol con el que se muestra la app (puede ser 'miembro' aunque la cuenta sea admin)
  const [rolVista, setRolVista] = useState(null)

  const [personas, setPersonas] = useState([])
  const [familias, setFamilias] = useState([])
  const [seguimientos, setSeguimientos] = useState([])
  const [grupos, setGrupos] = useState([])
  const [reuniones, setReuniones] = useState([])
  const [roles, setRoles] = useState([])
  const [usuariosSistema, setUsuariosSistema] = useState([])
  const [error, setError] = useState(null)
  // true cuando el usuario llega desde el enlace "recuperar contraseña" del correo
  const [recuperandoClave, setRecuperandoClave] = useState(
    () => window.location.pathname === '/restablecer',
  )
  const navigate = useNavigate()

  async function cargarPerfilYDatos(userId, reintento = false) {
    if (!reintento) setError(null)

    const { data: usuarioData, error: usuarioError } = await supabase
      .from('usuarios_sistema')
      // '*' incluye "pendiente" si ya existe la columna (ver supabase/registro_miembros.sql)
      .select(
        `
        *,
        personas ( id, nombres, apellidos, email, telefono ),
        roles ( id, nombre, descripcion )
      `,
      )
      .eq('auth_user_id', userId)
      .maybeSingle()

    if (usuarioError) {
      setError(`Error consultando perfil: ${usuarioError.message}`)
      setPerfilListo(true)
      return
    }

    // Cuenta de acceso sin persona ni rol asignados. Si se registró desde el login
    // (antes de que existiera el trigger), la base de datos le crea el perfil ahora.
    if (!usuarioData) {
      if (!reintento) {
        const { data: reparada } = await supabase.rpc('completar_mi_perfil')
        if (reparada) return cargarPerfilYDatos(userId, true)
      }
      setError(
        'Tu cuenta aún no tiene un perfil asignado. Pide a un administrador que la vincule en Usuarios y Roles.',
      )
      await supabase.auth.signOut()
      return
    }

    if (usuarioData.pendiente) {
      setError(
        'Tu cuenta está pendiente de aprobación. Un administrador debe activarla antes de que puedas entrar.',
      )
      await supabase.auth.signOut()
      return
    }

    if (usuarioData && usuarioData.activo === false) {
      setError('Tu cuenta está suspendida. Contacta al administrador.')
      await supabase.auth.signOut()
      return
    }

    // Vista elegida en el login. Elegir "Administrador" con una cuenta que no es
    // del equipo se rechaza; elegir "Miembro" siempre se permite.
    const rolReal = usuarioData.roles?.nombre
    const vista = obtenerVista()
    if (vista === VISTAS.admin && !esEquipo(rolReal)) {
      setError('Esta cuenta no tiene permisos de administración. Ingresa como Miembro.')
      await supabase.auth.signOut()
      return
    }
    const rol = vista === VISTAS.miembro ? 'miembro' : rolReal
    const esAdmin = rol === 'admin'

    setPerfilUsuario(usuarioData)
    setRolVista(rol)

    // Miembros (o cuentas sin rol): solo cargan el calendario, sin datos de otras personas.
    if (!esEquipo(rol)) {
      const { data, error: reunionesError } = await supabase
        .from('reuniones')
        .select('id, titulo, categoria, fecha, lugar, notas')
        .order('fecha', { ascending: false })
        .order('id', { ascending: false })

      setPersonas([])
      setFamilias([])
      setSeguimientos([])
      setGrupos([])
      setRoles([])
      setUsuariosSistema([])
      setReuniones(data || [])
      setPerfilListo(true)
      if (reunionesError) setError(reunionesError.message)
      return
    }

    setPerfilListo(true)

    const consultas = [
      supabase.from('personas').select('*').order('id', { ascending: false }),
      supabase
        .from('familias')
        .select(
          `
          id,
          nombre_familia,
          telefono_hogar,
          persona_familia (
            parentesco,
            personas ( id, nombres, apellidos, etapa )
          )
        `,
        )
        .order('id', { ascending: false }),
      supabase
        .from('seguimientos')
        .select(
          `
          id,
          fecha_contacto,
          tipo,
          resultado,
          notas,
          persona:personas!seguimientos_persona_id_fkey ( id, nombres, apellidos, etapa ),
          lider:personas!seguimientos_lider_id_fkey ( id, nombres, apellidos )
        `,
        )
        .order('fecha_contacto', { ascending: false })
        .order('id', { ascending: false }),
      supabase
        .from('grupos')
        .select(
          `
          id,
          nombre,
          tipo,
          dia_horario,
          activo,
          grupo_padre:grupos!grupo_padre_id ( id, nombre, tipo ),
          grupo_miembros (
            rol_en_grupo,
            fecha_ingreso,
            personas ( id, nombres, apellidos, etapa )
          )
        `,
        )
        .order('id', { ascending: false }),
      supabase
        .from('reuniones')
        .select(
          `
          id,
          titulo,
          categoria,
          fecha,
          lugar,
          notas,
          asistencias (
            hora_registro,
            personas ( id, nombres, apellidos, etapa )
          )
        `,
        )
        .order('fecha', { ascending: false })
        .order('id', { ascending: false }),
    ]

    if (esAdmin) {
      consultas.push(
        supabase.from('roles').select('*').order('id', { ascending: true }),
        supabase
          .from('usuarios_sistema')
          .select(
            `
            *,
            personas ( id, nombres, apellidos, email, telefono ),
            roles ( id, nombre )
          `,
          )
          .order('id', { ascending: true }),
      )
    }

    const resultados = await Promise.all(consultas)
    const [
      personasRes,
      familiasRes,
      seguimientosRes,
      gruposRes,
      reunionesRes,
      rolesRes,
      usuariosRes,
    ] = resultados

    if (personasRes.error) return setError(personasRes.error.message)
    if (familiasRes.error) return setError(familiasRes.error.message)
    if (seguimientosRes.error) return setError(seguimientosRes.error.message)
    if (gruposRes.error) return setError(gruposRes.error.message)
    if (reunionesRes.error) return setError(reunionesRes.error.message)

    setPersonas(personasRes.data || [])
    setFamilias(familiasRes.data || [])
    setSeguimientos(seguimientosRes.data || [])
    setGrupos(gruposRes.data || [])
    setReuniones(reunionesRes.data || [])

    if (esAdmin) {
      if (rolesRes?.error) return setError(rolesRes.error.message)
      if (usuariosRes?.error) return setError(usuariosRes.error.message)
      setRoles(rolesRes?.data || [])
      setUsuariosSistema(usuariosRes?.data || [])
    } else {
      setRoles([])
      setUsuariosSistema([])
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const currentSession = data.session ?? null
      setSession(currentSession)
      if (currentSession?.user?.id) cargarPerfilYDatos(currentSession.user.id)
      setCargandoAuth(false)
    })

    const { data: authListener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecuperandoClave(true)
      setSession(newSession)
      if (newSession?.user?.id) {
        cargarPerfilYDatos(newSession.user.id)
      } else {
        setPerfilUsuario(null)
        setRolVista(null)
        setPerfilListo(false)
        borrarVista()
        setPersonas([])
        setFamilias([])
        setSeguimientos([])
        setGrupos([])
        setReuniones([])
        setRoles([])
        setUsuariosSistema([])
      }
    })

    return () => authListener.subscription.unsubscribe()
  }, [])

  if (cargandoAuth) {
    return <div style={{ padding: 24, fontFamily: 'sans-serif' }}>Cargando sesión...</div>
  }

  if (recuperandoClave) {
    return (
      <RestablecerClave
        session={session}
        onTerminar={() => {
          setRecuperandoClave(false)
          navigate('/', { replace: true })
        }}
      />
    )
  }

  // Sin sesión: "/" muestra la landing page y cualquier otra ruta (/login) el login.
  // Al iniciar sesión, la ruta "*" de abajo redirige /login al panel de inicio.
  if (!session) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<LoginForm error={error} setError={setError} />} />
      </Routes>
    )
  }

  // Esperar el perfil para saber qué puede ver el usuario (evita mostrar módulos de más)
  if (!perfilListo) {
    return <div style={{ padding: 24, fontFamily: 'sans-serif' }}>Cargando perfil...</div>
  }

  const recargar = () => session?.user?.id && cargarPerfilYDatos(session.user.id)

  // Permisos según el rol de la vista actual
  const rolReal = perfilUsuario?.roles?.nombre
  const rolActual = rolVista
  // Las cuentas del equipo pueden alternar entre la vista de miembro y la de administración
  const cambioDeVista = esEquipo(rolReal)
    ? rolActual === 'miembro'
      ? { etiqueta: 'Ir a vista de administración', vista: VISTAS.admin }
      : { etiqueta: 'Ir a vista de miembro', vista: VISTAS.miembro }
    : null

  function cambiarVista(vista) {
    guardarVista(vista)
    setPerfilListo(false)
    navigate('/', { replace: true })
    recargar()
  }
  const esAdmin = rolActual === 'admin'
  const equipo = esEquipo(rolActual)
  const puedeBorrar = rolActual === 'admin' || rolActual === 'pastor'
  const modulos = modulosVisibles(rolActual)
  const puedeVer = (id) => modulos.some((m) => m.id === id)

  const nombreUsuario = perfilUsuario?.personas
    ? `${perfilUsuario.personas.nombres} ${perfilUsuario.personas.apellidos}`
    : session.user.email

  const propsComunes = { personas, puedeBorrar, onRecargar: recargar, setError }

  return (
    <Routes>
      <Route
        element={
          <AppLayout
            modulos={modulos}
            nombreUsuario={nombreUsuario}
            rol={rolActual}
            error={error}
            cambioDeVista={cambioDeVista}
            onCambiarVista={cambiarVista}
            onCerrarSesion={() => supabase.auth.signOut()}
          />
        }
      >
        <Route
          index
          element={
            <Inicio
              perfilUsuario={perfilUsuario}
              emailSesion={session.user.email}
              ultimoAcceso={session.user.last_sign_in_at}
              modulos={modulos}
              personas={personas}
              seguimientos={seguimientos}
              grupos={grupos}
              familias={familias}
              reuniones={reuniones}
              esEquipo={equipo}
            />
          }
        />
        <Route
          path="perfil"
          element={
            <Perfil
              perfilUsuario={perfilUsuario}
              usuarioAuth={session.user}
              onRecargar={recargar}
            />
          }
        />
        {/* Solo se registran las rutas que el rol puede ver; el resto cae en "*" y vuelve al inicio */}
        {puedeVer('personas') && (
          <Route path="personas" element={<PersonasTab {...propsComunes} />} />
        )}
        {puedeVer('seguimientos') && (
          <Route
            path="seguimientos"
            element={<SeguimientosTab {...propsComunes} seguimientos={seguimientos} />}
          />
        )}
        {puedeVer('grupos') && (
          <Route path="grupos" element={<GruposTab {...propsComunes} grupos={grupos} />} />
        )}
        {puedeVer('familias') && (
          <Route path="familias" element={<FamiliasTab {...propsComunes} familias={familias} />} />
        )}
        {puedeVer('reuniones') && (
          <Route
            path="reuniones"
            element={<ReunionesTab {...propsComunes} reuniones={reuniones} />}
          />
        )}
        {puedeVer('calendario') && (
          <Route
            path="calendario"
            element={
              <CalendarioTab
                reuniones={reuniones}
                puedeEditar={equipo}
                puedeBorrar={puedeBorrar}
                onRecargar={recargar}
                setError={setError}
              />
            }
          />
        )}
        {esAdmin && (
          <Route
            path="usuarios"
            element={
              <UsuariosTab
                personas={personas}
                roles={roles}
                usuariosSistema={usuariosSistema}
                onRecargar={recargar}
                setError={setError}
              />
            }
          />
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
