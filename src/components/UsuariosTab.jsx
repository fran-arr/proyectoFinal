import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon/Icon'
import { humanizar, iniciales } from '../utils/texto'
import ui from '../styles/modulo.module.css'

export default function UsuariosTab({ personas, roles, usuariosSistema, onRecargar, setError }) {
  const [cuentasAuth, setCuentasAuth] = useState([])
  const [authUserId, setAuthUserId] = useState('')
  const [personaId, setPersonaId] = useState('')
  const [rolId, setRolId] = useState('')
  const [username, setUsername] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function cargarCuentasAuth() {
    const { data, error } = await supabase.rpc('listar_cuentas_auth')
    if (error) {
      setError(`No se pudieron cargar cuentas Auth: ${error.message}`)
      return
    }
    setCuentasAuth(data || [])
  }

  useEffect(() => {
    cargarCuentasAuth()
  }, [])

  // Filtrar cuentas de Auth que todavía no tienen fila en usuarios_sistema
  const idsVinculados = new Set(usuariosSistema.map((u) => u.auth_user_id).filter(Boolean))
  const cuentasDisponibles = cuentasAuth.filter((c) => !idsVinculados.has(c.id))

  async function handleVincularUsuario(e) {
    e.preventDefault()
    if (!authUserId || !personaId || !rolId) return

    setGuardando(true)
    setError(null)

    const cuentaElegida = cuentasAuth.find((c) => c.id === authUserId)
    const usernameFinal =
      username.trim() ||
      (cuentaElegida?.email ? cuentaElegida.email.split('@')[0] : `user_${Date.now()}`)

    const { error } = await supabase.from('usuarios_sistema').insert([
      {
        auth_user_id: authUserId,
        persona_id: Number(personaId),
        rol_id: Number(rolId),
        username: usernameFinal,
        activo: true,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setAuthUserId('')
    setPersonaId('')
    setRolId('')
    setUsername('')
    onRecargar()
  }

  async function handleCambiarRol(usuarioId, nuevoRolId) {
    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('usuarios_sistema')
      .update({ rol_id: Number(nuevoRolId) })
      .eq('id', usuarioId)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  // Solicitudes de registro público (rol miembro, pendientes de aprobación)
  const pendientes = usuariosSistema.filter((u) => u.pendiente)
  const usuariosAprobados = usuariosSistema.filter((u) => !u.pendiente)

  async function handleResolverSolicitud(usuario, aprobar) {
    const nombre = usuario.personas
      ? `${usuario.personas.nombres} ${usuario.personas.apellidos}`
      : usuario.username
    if (
      !aprobar &&
      !window.confirm(`¿Rechazar la solicitud de ${nombre}? La cuenta quedará suspendida.`)
    ) {
      return
    }

    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('usuarios_sistema')
      .update({ pendiente: false, activo: aprobar })
      .eq('id', usuario.id)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  async function handleToggleActivo(usuarioId, estadoActual) {
    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('usuarios_sistema')
      .update({ activo: !estadoActual })
      .eq('id', usuarioId)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  const COLOR_ROL = { admin: 'morado', pastor: 'azul', lider: 'amarillo', miembro: 'verde' }
  const nombreDe = (u) =>
    u.personas ? `${u.personas.nombres} ${u.personas.apellidos}` : u.username

  return (
    <div className={ui.pagina}>
      {pendientes.length > 0 && (
        <section className={`${ui.tarjeta} ${ui.aviso}`}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="user" size={18} /> Solicitudes pendientes
              <span className={ui.contador}>{pendientes.length}</span>
            </h3>
          </div>
          <p className={ui.ayuda}>
            Cuentas que esperan aprobación. Al aprobar entran con rol <strong>miembro</strong>;
            después puedes cambiarles el rol en la lista de abajo.
          </p>
          <ul className={ui.lista}>
            {pendientes.map((u) => {
              const cuenta = cuentasAuth.find((c) => c.id === u.auth_user_id)
              return (
                <li key={u.id} className={ui.item}>
                  <div className={ui.itemPrincipal}>
                    <span className={ui.avatar} aria-hidden="true">
                      {iniciales(nombreDe(u))}
                    </span>
                    <div className={ui.itemTexto}>
                      <span className={ui.itemTitulo}>{nombreDe(u)}</span>
                      <span className={ui.itemMeta}>
                        <span>{cuenta?.email || u.personas?.email || u.username}</span>
                        {u.personas?.telefono && <span>{u.personas.telefono}</span>}
                      </span>
                    </div>
                  </div>
                  <div className={ui.acciones}>
                    <button
                      type="button"
                      className={`${ui.boton} ${ui.pequeno} ${ui.primario}`}
                      disabled={guardando}
                      onClick={() => handleResolverSolicitud(u, true)}
                    >
                      Aprobar
                    </button>
                    <button
                      type="button"
                      className={`${ui.boton} ${ui.pequeno} ${ui.peligro}`}
                      disabled={guardando}
                      onClick={() => handleResolverSolicitud(u, false)}
                    >
                      Rechazar
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="plus" size={18} /> Vincular cuenta de acceso
          </h3>
        </div>
        <p className={ui.ayuda}>
          Para cuentas creadas a mano en <strong>Supabase → Authentication → Users</strong>. Las que
          se registran desde el login quedan vinculadas automáticamente.
        </p>
        <form onSubmit={handleVincularUsuario} className={ui.formulario}>
          <label className={ui.campo}>
            Cuenta de correo *
            <select
              className={ui.control}
              value={authUserId}
              onChange={(e) => setAuthUserId(e.target.value)}
              required
            >
              <option value="">
                {cuentasDisponibles.length ? 'Seleccionar...' : 'No hay cuentas sin vincular'}
              </option>
              {cuentasDisponibles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.email}
                </option>
              ))}
            </select>
          </label>
          <label className={ui.campo}>
            Persona asociada *
            <select
              className={ui.control}
              value={personaId}
              onChange={(e) => setPersonaId(e.target.value)}
              required
            >
              <option value="">Seleccionar...</option>
              {personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombres} {p.apellidos} ({humanizar(p.etapa)})
                </option>
              ))}
            </select>
          </label>
          <label className={ui.campo}>
            Rol *
            <select
              className={ui.control}
              value={rolId}
              onChange={(e) => setRolId(e.target.value)}
              required
            >
              <option value="">Seleccionar...</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {humanizar(r.nombre)}
                </option>
              ))}
            </select>
          </label>
          <label className={ui.campo}>
            Usuario (opcional)
            <input
              className={ui.control}
              type="text"
              placeholder="Se toma del correo"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Vincular usuario'}
          </button>
        </form>
      </section>

      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="shield" size={18} /> Usuarios del sistema
            <span className={ui.contador}>{usuariosAprobados.length}</span>
          </h3>
        </div>

        {usuariosAprobados.length === 0 ? (
          <p className={ui.vacio}>Aún no hay usuarios vinculados.</p>
        ) : (
          <ul className={ui.lista}>
            {usuariosAprobados.map((u) => {
              const cuenta = cuentasAuth.find((c) => c.id === u.auth_user_id)
              return (
                <li key={u.id} className={ui.item}>
                  <div className={ui.itemPrincipal}>
                    <span className={ui.avatar} aria-hidden="true">
                      {iniciales(nombreDe(u))}
                    </span>
                    <div className={ui.itemTexto}>
                      <span className={ui.itemTitulo}>{nombreDe(u)}</span>
                      <span className={ui.itemMeta}>
                        <span>{cuenta?.email || u.username}</span>
                        <span className={`${ui.badge} ${ui[COLOR_ROL[u.roles?.nombre] || 'gris']}`}>
                          {humanizar(u.roles?.nombre)}
                        </span>
                        <span className={`${ui.badge} ${u.activo ? ui.verde : ui.rojo}`}>
                          {u.activo ? 'Activo' : 'Suspendido'}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className={ui.acciones}>
                    <select
                      className={`${ui.control} ${ui.controlPequeno}`}
                      value={u.rol_id}
                      disabled={guardando}
                      onChange={(e) => handleCambiarRol(u.id, e.target.value)}
                      aria-label={`Cambiar rol de ${nombreDe(u)}`}
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {humanizar(r.nombre)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={`${ui.boton} ${ui.pequeno} ${u.activo ? ui.peligro : ''}`}
                      disabled={guardando}
                      onClick={() => handleToggleActivo(u.id, u.activo)}
                    >
                      {u.activo ? 'Suspender' : 'Reactivar'}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section> 
    </div>
  )
}
