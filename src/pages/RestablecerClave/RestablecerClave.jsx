import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import CampoClave from '../../components/CampoClave/CampoClave'
// Reutiliza el mismo diseño del login.
import styles from '../../components/LoginForm/LoginForm.module.css'

const LARGO_MINIMO_CLAVE = 8

// Si el enlace expiró, Supabase redirige con #error_description=... en la URL.
function leerErrorDeUrl() {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const codigo = params.get('error_code')
  if (!codigo) return null
  if (codigo === 'otp_expired') return 'El enlace expiró o ya fue usado. Solicita uno nuevo.'
  return params.get('error_description') || 'El enlace no es válido.'
}

export default function RestablecerClave({ session, onTerminar }) {
  const [errorUrl] = useState(leerErrorDeUrl)
  const [clave, setClave] = useState('')
  const [claveRepetida, setClaveRepetida] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)
  const [listo, setListo] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    if (clave.length < LARGO_MINIMO_CLAVE) {
      return setError(`La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`)
    }
    if (clave !== claveRepetida) {
      return setError('Las contraseñas no coinciden.')
    }

    setCargando(true)
    const { error: updateError } = await supabase.auth.updateUser({ password: clave })
    setCargando(false)

    if (updateError) return setError(updateError.message)
    setListo(true)
  }

  // Sin sesión de recuperación: el enlace no sirve (expiró, se abrió en otro navegador, etc.)
  const enlaceInvalido = !session || errorUrl

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          GESTIÓN<span className={styles.titleAccent}>IGLESIA</span>
        </h1>
      </header>

      <main className={styles.card}>
        {enlaceInvalido ? (
          <>
            <p className={styles.subtitle}>No se pudo validar el enlace</p>
            <p className={styles.error} role="alert">
              {errorUrl || 'El enlace no es válido o expiró. Solicita uno nuevo desde el login.'}
            </p>
            <button type="button" className={styles.submit} onClick={onTerminar}>
              Ir al inicio de sesión
            </button>
          </>
        ) : listo ? (
          <>
            <p className={styles.subtitle}>¡Listo!</p>
            <p className={styles.success} role="status">
              Tu contraseña fue actualizada correctamente.
            </p>
            <button type="button" className={styles.submit} onClick={onTerminar}>
              Entrar al panel
            </button>
          </>
        ) : (
          <>
            <p className={styles.subtitle}>Crea tu nueva contraseña</p>

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <label className={styles.field}>
                <span className={styles.label}>Nueva contraseña</span>
                <CampoClave
                  className={styles.input}
                  autoComplete="new-password"
                  minLength={LARGO_MINIMO_CLAVE}
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  required
                />
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Repetir contraseña</span>
                <CampoClave
                  className={styles.input}
                  autoComplete="new-password"
                  minLength={LARGO_MINIMO_CLAVE}
                  value={claveRepetida}
                  onChange={(e) => setClaveRepetida(e.target.value)}
                  required
                />
              </label>

              <button type="submit" className={styles.submit} disabled={cargando}>
                {cargando ? 'Guardando...' : 'Guardar contraseña'}
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  )
}
