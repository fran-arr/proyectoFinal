import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { VISTAS, guardarVista } from '../../config/vista'
import CampoClave from '../CampoClave/CampoClave'
import Icon from '../Icon/Icon'
import styles from './LoginForm.module.css'

const LARGO_MINIMO_CLAVE = 8

const TIPOS = {
  [VISTAS.miembro]: {
    titulo: 'Miembro',
    descripcion: 'Calendario de actividades y tu perfil',
    icono: 'users',
  },
  [VISTAS.admin]: {
    titulo: 'Administrador',
    descripcion: 'Pastores, líderes y administración de la iglesia',
    icono: 'shield',
  },
}

const SUBTITULOS = {
  login: 'Inicia sesión con tu cuenta',
  recuperar: 'Escribe tu correo y te enviaremos un enlace para recuperar tu contraseña',
  registro: {
    [VISTAS.miembro]: 'Crea tu cuenta de miembro',
    [VISTAS.admin]: 'Crea una cuenta de administrador con el código entregado por la iglesia',
  },
}

const TRADUCCIONES_ERROR = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'Email not confirmed': 'Debes confirmar tu correo antes de entrar. Revisa tu bandeja de entrada.',
  'User already registered': 'Ya existe una cuenta con ese correo. Inicia sesión.',
  'Database error saving new user':
    'No se pudo crear la cuenta. Revisa el código de administrador e inténtalo de nuevo.',
}

const traducir = (mensaje) => TRADUCCIONES_ERROR[mensaje] || mensaje

const REGISTRO_VACIO = {
  nombres: '',
  apellidos: '',
  telefono: '',
  claveRepetida: '',
  codigoAdmin: '',
}

export default function LoginForm({ error, setError }) {
  const [tipo, setTipo] = useState(null) // null | 'miembro' | 'admin'
  const [modo, setModo] = useState('login') // 'login' | 'recuperar' | 'registro'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [registro, setRegistro] = useState(REGISTRO_VACIO)
  const [cargando, setCargando] = useState(false)
  const [mensaje, setMensaje] = useState(null)
  const navigate = useNavigate()

  function limpiarFormulario() {
    setPassword('')
    setRegistro(REGISTRO_VACIO)
    setError(null)
    setMensaje(null)
  }

  function elegirTipo(nuevoTipo) {
    limpiarFormulario()
    setModo('login')
    setTipo(nuevoTipo)
  }

  function cambiarModo(nuevoModo) {
    limpiarFormulario()
    setModo(nuevoModo)
  }

  function cambiarRegistro(e) {
    setRegistro((r) => ({ ...r, [e.target.name]: e.target.value }))
  }

  async function handleLogin(e) {
    e.preventDefault()
    setCargando(true)
    setError(null)

    guardarVista(tipo)
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    setCargando(false)
    if (loginError) return setError(traducir(loginError.message))

    setPassword('')
    navigate('/', { replace: true }) // siempre entrar al panel de inicio
  }

  async function handleRecuperar(e) {
    e.preventDefault()
    setCargando(true)
    setError(null)
    setMensaje(null)

    const { error: recuperarError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/restablecer`,
    })

    setCargando(false)
    if (recuperarError) return setError(recuperarError.message)

    // Mensaje genérico: no revela si el correo existe o no.
    setMensaje(
      'Si el correo está registrado, recibirás un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.',
    )
  }

  async function handleRegistro(e) {
    e.preventDefault()
    setError(null)
    setMensaje(null)

    if (!registro.nombres.trim() || !registro.apellidos.trim()) {
      return setError('Nombres y apellidos son obligatorios.')
    }
    if (password.length < LARGO_MINIMO_CLAVE) {
      return setError(`La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`)
    }
    if (password !== registro.claveRepetida) {
      return setError('Las contraseñas no coinciden.')
    }

    setCargando(true)

    const codigoLimpio = registro.codigoAdmin.trim()

    // Aviso amable si el código es incorrecto. La validación que realmente
    // cuenta la hace la base de datos al crear la cuenta.
    if (tipo === VISTAS.admin) {
      const { data: codigoValido, error: codigoError } = await supabase.rpc('codigo_admin_valido', {
        p_codigo: codigoLimpio,
      })
      if (codigoError || !codigoValido) {
        setCargando(false)
        return setError(
          codigoError
            ? `No se pudo verificar el código: ${codigoError.message}`
            : 'El código de administrador es incorrecto.',
        )
      }
    }

    guardarVista(tipo)
    const { data, error: registroError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          registro_publico: true,
          tipo_cuenta: tipo,
          codigo_admin: tipo === VISTAS.admin ? codigoLimpio : undefined,
          nombres: registro.nombres.trim(),
          apellidos: registro.apellidos.trim(),
          telefono: registro.telefono.trim(),
        },
      },
    })
    setCargando(false)

    if (registroError) return setError(traducir(registroError.message))

    // Si Supabase tiene activada la confirmación de correo, todavía no hay sesión.
    if (!data.session) {
      limpiarFormulario()
      setModo('login')
      setMensaje('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.')
      return
    }

    navigate('/', { replace: true })
  }

  const encabezado = (
    <header className={styles.header}>
      <h1 className={styles.title}>
        GESTIÓN<span className={styles.titleAccent}>IGLESIA</span>
      </h1>
    </header>
  )

  const avisos = (
    <>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {mensaje && (
        <p className={styles.success} role="status">
          {mensaje}
        </p>
      )}
    </>
  )

  const volver = (
    <Link to="/" className={styles.volver}>
      ← Volver a la página principal
    </Link>
  )

  // ---------- Paso 1: elegir tipo de cuenta ----------
  if (!tipo) {
    return (
      <div className={styles.page}>
        {encabezado}
        <main className={styles.card}>
          <p className={styles.subtitle}>¿Cómo quieres ingresar?</p>
          {avisos}
          <div className={styles.tipos}>
            {Object.entries(TIPOS).map(([clave, t]) => (
              <button
                key={clave}
                type="button"
                className={styles.tipo}
                onClick={() => elegirTipo(clave)}
              >
                <Icon name={t.icono} size={28} />
                <strong>{t.titulo}</strong>
                <span>{t.descripcion}</span>
              </button>
            ))}
          </div>
        </main>
        {volver}
      </div>
    )
  }

  // ---------- Paso 2: iniciar sesión / crear cuenta / recuperar ----------
  const esAdmin = tipo === VISTAS.admin
  const subtitulo = modo === 'registro' ? SUBTITULOS.registro[tipo] : SUBTITULOS[modo]
  const manejadores = { login: handleLogin, recuperar: handleRecuperar, registro: handleRegistro }
  const textosBoton = {
    login: cargando ? 'Entrando...' : 'Iniciar sesión',
    recuperar: cargando ? 'Enviando...' : 'Enviar enlace',
    registro: cargando ? 'Creando cuenta...' : 'Crear cuenta',
  }

  return (
    <div className={styles.page}>
      {encabezado}

      <main className={styles.card}>
        <div className={styles.tipoElegido}>
          <span>
            <Icon name={TIPOS[tipo].icono} size={16} /> {TIPOS[tipo].titulo}
          </span>
          <button type="button" className={styles.linkButton} onClick={() => setTipo(null)}>
            Cambiar
          </button>
        </div>

        <p className={styles.subtitle}>{subtitulo}</p>
        {avisos}

        <form onSubmit={manejadores[modo]} className={styles.form}>
          {modo === 'registro' && (
            <>
              <div className={styles.row}>
                <label className={styles.field}>
                  <span className={styles.label}>Nombres</span>
                  <input
                    className={styles.input}
                    name="nombres"
                    autoComplete="given-name"
                    value={registro.nombres}
                    onChange={cambiarRegistro}
                    required
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.label}>Apellidos</span>
                  <input
                    className={styles.input}
                    name="apellidos"
                    autoComplete="family-name"
                    value={registro.apellidos}
                    onChange={cambiarRegistro}
                    required
                  />
                </label>
              </div>
              <label className={styles.field}>
                <span className={styles.label}>Teléfono (opcional)</span>
                <input
                  className={styles.input}
                  name="telefono"
                  type="tel"
                  autoComplete="tel"
                  value={registro.telefono}
                  onChange={cambiarRegistro}
                />
              </label>
            </>
          )}

          <label className={styles.field}>
            <span className={styles.label}>Correo electrónico</span>
            <input
              className={styles.input}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          {modo !== 'recuperar' && (
            <label className={styles.field}>
              <span className={styles.label}>Contraseña</span>
              <CampoClave
                className={styles.input}
                autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
                minLength={modo === 'registro' ? LARGO_MINIMO_CLAVE : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
          )}

          {modo === 'registro' && (
            <label className={styles.field}>
              <span className={styles.label}>Repetir contraseña</span>
              <CampoClave
                className={styles.input}
                name="claveRepetida"
                autoComplete="new-password"
                minLength={LARGO_MINIMO_CLAVE}
                value={registro.claveRepetida}
                onChange={cambiarRegistro}
                required
              />
            </label>
          )}

          {modo === 'registro' && esAdmin && (
            <label className={styles.field}>
              <span className={styles.label}>Código de administrador</span>
              <CampoClave
                className={styles.input}
                name="codigoAdmin"
                autoComplete="off"
                value={registro.codigoAdmin}
                onChange={cambiarRegistro}
                required
              />
            </label>
          )}

          <button type="submit" className={styles.submit} disabled={cargando}>
            {textosBoton[modo]}
          </button>
        </form>

        <div className={styles.links}>
          {modo === 'login' ? (
            <>
              <button
                type="button"
                className={styles.linkButton}
                onClick={() => cambiarModo('recuperar')}
              >
                ¿Olvidaste tu contraseña?
              </button>
              <p className={styles.linkText}>
                ¿No tienes cuenta?{' '}
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => cambiarModo('registro')}
                >
                  Crear cuenta {esAdmin ? 'de administrador' : 'de miembro'}
                </button>
              </p>
            </>
          ) : (
            <button
              type="button"
              className={styles.linkButton}
              onClick={() => cambiarModo('login')}
            >
              Volver a iniciar sesión
            </button>
          )}
        </div>
      </main>
      {volver}
    </div>
  )
}