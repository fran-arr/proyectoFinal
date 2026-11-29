import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon/Icon'
import { humanizar } from '../utils/texto'
import ui from '../styles/modulo.module.css'

export default function GruposTab({ personas, grupos, puedeBorrar, onRecargar, setError }) {
  const [nombreGrupo, setNombreGrupo] = useState('')
  const [tipoGrupo, setTipoGrupo] = useState('celula')
  const [diaHorario, setDiaHorario] = useState('')
  const [grupoPadreId, setGrupoPadreId] = useState('')

  const [personaId, setPersonaId] = useState('')
  const [grupoId, setGrupoId] = useState('')
  const [rolEnGrupo, setRolEnGrupo] = useState('integrante')
  const [guardando, setGuardando] = useState(false)

  // Edición de grupo
  const [editGrupoId, setEditGrupoId] = useState(null)
  const [editNombre, setEditNombre] = useState('')
  const [editTipo, setEditTipo] = useState('celula')
  const [editHorario, setEditHorario] = useState('')

  async function handleAgregarGrupo(e) {
    e.preventDefault()
    if (!nombreGrupo.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('grupos').insert([
      {
        nombre: nombreGrupo.trim(),
        tipo: tipoGrupo,
        dia_horario: diaHorario.trim() || null,
        grupo_padre_id: grupoPadreId ? Number(grupoPadreId) : null,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setNombreGrupo('')
    setTipoGrupo('celula')
    setDiaHorario('')
    setGrupoPadreId('')
    onRecargar()
  }

  function empezarEditarGrupo(grupo) {
    setEditGrupoId(grupo.id)
    setEditNombre(grupo.nombre || '')
    setEditTipo(grupo.tipo || 'celula')
    setEditHorario(grupo.dia_horario || '')
  }

  async function handleGuardarGrupo(e, id) {
    e.preventDefault()
    if (!editNombre.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('grupos')
      .update({
        nombre: editNombre.trim(),
        tipo: editTipo,
        dia_horario: editHorario.trim() || null,
      })
      .eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)

    setEditGrupoId(null)
    onRecargar()
  }

  async function handleEliminarGrupo(id, nombre) {
    if (!window.confirm(`¿Eliminar el grupo "${nombre}"?`)) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('grupos').delete().eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  async function handleAsignarPersona(e) {
    e.preventDefault()
    if (!personaId || !grupoId) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('grupo_miembros').insert([
      {
        persona_id: Number(personaId),
        grupo_id: Number(grupoId),
        rol_en_grupo: rolEnGrupo,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setPersonaId('')
    setGrupoId('')
    setRolEnGrupo('integrante')
    onRecargar()
  }

  async function handleQuitarIntegrante(idGrupo, idPersona) {
    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('grupo_miembros')
      .delete()
      .eq('grupo_id', idGrupo)
      .eq('persona_id', idPersona)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  const opcionesTipo = (
    <>
      <option value="celula">Célula</option>
      <option value="red">Red</option>
      <option value="g12">G12</option>
      <option value="ministerio">Ministerio</option>
    </>
  )
  const COLOR_TIPO = { celula: 'verde', red: 'azul', g12: 'morado', ministerio: 'amarillo' }
  const NOMBRE_TIPO = { celula: 'Célula', red: 'Red', g12: 'G12', ministerio: 'Ministerio' }

  return (
    <div className={ui.pagina}>
      <div className={ui.dosColumnas}>
        <section className={ui.tarjeta}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="plus" size={18} /> Crear grupo
            </h3>
          </div>
          <form onSubmit={handleAgregarGrupo} className={ui.formulario}>
            <label className={ui.campo}>
              Nombre del grupo *
              <input
                className={ui.control}
                type="text"
                value={nombreGrupo}
                onChange={(e) => setNombreGrupo(e.target.value)}
                required
              />
            </label>
            <label className={ui.campo}>
              Tipo
              <select
                className={ui.control}
                value={tipoGrupo}
                onChange={(e) => setTipoGrupo(e.target.value)}
              >
                {opcionesTipo}
              </select>
            </label>
            <label className={ui.campo}>
              Día y horario
              <input
                className={ui.control}
                type="text"
                placeholder="Ej. Jueves 20:00"
                value={diaHorario}
                onChange={(e) => setDiaHorario(e.target.value)}
              />
            </label>
            <label className={ui.campo}>
              Grupo padre
              <select
                className={ui.control}
                value={grupoPadreId}
                onChange={(e) => setGrupoPadreId(e.target.value)}
              >
                <option value="">Ninguno</option>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre} ({NOMBRE_TIPO[g.tipo] || g.tipo})
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
              {guardando ? 'Guardando...' : 'Crear grupo'}
            </button>
          </form>
        </section>

        <section className={ui.tarjeta}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="users" size={18} /> Asignar persona a grupo
            </h3>
          </div>
          <form onSubmit={handleAsignarPersona} className={ui.formulario}>
            <label className={ui.campo}>
              Persona *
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
              Grupo *
              <select
                className={ui.control}
                value={grupoId}
                onChange={(e) => setGrupoId(e.target.value)}
                required
              >
                <option value="">Seleccionar...</option>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre} ({NOMBRE_TIPO[g.tipo] || g.tipo})
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.campo}>
              Rol en el grupo
              <select
                className={ui.control}
                value={rolEnGrupo}
                onChange={(e) => setRolEnGrupo(e.target.value)}
              >
                <option value="integrante">Integrante</option>
                <option value="co_lider">Co-líder</option>
                <option value="lider">Líder</option>
              </select>
            </label>
            <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
              Vincular a grupo
            </button>
          </form>
        </section>
      </div>

      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="layers" size={18} /> Grupos registrados
            <span className={ui.contador}>{grupos.length}</span>
          </h3>
        </div>

        {grupos.length === 0 ? (
          <p className={ui.vacio}>Aún no hay grupos. Crea el primero arriba.</p>
        ) : (
          <ul className={ui.lista}>
            {grupos.map((grupo) => {
              const miembros = grupo.grupo_miembros || []
              return (
                <li key={grupo.id} className={`${ui.item} ${ui.itemBloque}`}>
                  {editGrupoId === grupo.id ? (
                    <form
                      onSubmit={(e) => handleGuardarGrupo(e, grupo.id)}
                      className={`${ui.formulario} ${ui.edicion}`}
                    >
                      <label className={ui.campo}>
                        Nombre *
                        <input
                          className={ui.control}
                          type="text"
                          value={editNombre}
                          onChange={(e) => setEditNombre(e.target.value)}
                          required
                        />
                      </label>
                      <label className={ui.campo}>
                        Tipo
                        <select
                          className={ui.control}
                          value={editTipo}
                          onChange={(e) => setEditTipo(e.target.value)}
                        >
                          {opcionesTipo}
                        </select>
                      </label>
                      <label className={ui.campo}>
                        Día y horario
                        <input
                          className={ui.control}
                          type="text"
                          value={editHorario}
                          onChange={(e) => setEditHorario(e.target.value)}
                        />
                      </label>
                      <div className={ui.acciones}>
                        <button
                          type="submit"
                          className={`${ui.boton} ${ui.primario}`}
                          disabled={guardando}
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          className={ui.boton}
                          onClick={() => setEditGrupoId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className={ui.filaItem}>
                      <div className={ui.itemTexto}>
                        <span className={ui.itemTitulo}>{grupo.nombre}</span>
                        <span className={ui.itemMeta}>
                          <span className={`${ui.badge} ${ui[COLOR_TIPO[grupo.tipo] || 'gris']}`}>
                            {NOMBRE_TIPO[grupo.tipo] || humanizar(grupo.tipo)}
                          </span>
                          {grupo.activo === false && (
                            <span className={`${ui.badge} ${ui.gris}`}>Inactivo</span>
                          )}
                          {grupo.dia_horario && <span>{grupo.dia_horario}</span>}
                          {grupo.grupo_padre && <span>Depende de: {grupo.grupo_padre.nombre}</span>}
                          <span>
                            {miembros.length} {miembros.length === 1 ? 'integrante' : 'integrantes'}
                          </span>
                        </span>
                      </div>
                      <div className={ui.acciones}>
                        <button
                          type="button"
                          className={`${ui.boton} ${ui.pequeno}`}
                          disabled={guardando}
                          onClick={() => empezarEditarGrupo(grupo)}
                        >
                          <Icon name="edit" size={14} /> Editar
                        </button>
                        {puedeBorrar && (
                          <button
                            type="button"
                            className={`${ui.boton} ${ui.pequeno} ${ui.peligro}`}
                            disabled={guardando}
                            onClick={() => handleEliminarGrupo(grupo.id, grupo.nombre)}
                          >
                            <Icon name="trash" size={14} /> Eliminar
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {miembros.length > 0 && (
                    <ul className={ui.subLista}>
                      {miembros.map((rel, idx) => (
                        <li key={`${grupo.id}-${rel.personas?.id || idx}`} className={ui.chip}>
                          {rel.personas
                            ? `${rel.personas.nombres} ${rel.personas.apellidos}`
                            : 'Persona'}
                          <small>{humanizar(rel.rol_en_grupo)}</small>
                          {rel.personas?.id && (
                            <button
                              type="button"
                              className={ui.chipQuitar}
                              disabled={guardando}
                              onClick={() => handleQuitarIntegrante(grupo.id, rel.personas.id)}
                              aria-label={`Quitar a ${rel.personas.nombres} del grupo`}
                              title="Quitar del grupo"
                            >
                              <Icon name="close" size={14} />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
