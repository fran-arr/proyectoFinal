import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon/Icon'
import { COLOR_ETAPA, humanizar, iniciales } from '../utils/texto'
import ui from '../styles/modulo.module.css'

export default function PersonasTab({ personas, puedeBorrar, onRecargar, setError }) {
  const [nombres, setNombres] = useState('')
  const [apellidos, setApellidos] = useState('')
  const [telefono, setTelefono] = useState('')
  const [etapa, setEtapa] = useState('visita')
  const [busqueda, setBusqueda] = useState('')
  const [filtroEtapa, setFiltroEtapa] = useState('todas')
  const [guardando, setGuardando] = useState(false)

  // Estado de edición
  const [editandoId, setEditandoId] = useState(null)
  const [editNombres, setEditNombres] = useState('')
  const [editApellidos, setEditApellidos] = useState('')
  const [editTelefono, setEditTelefono] = useState('')
  const [editEtapa, setEditEtapa] = useState('visita')

  async function handleAgregar(e) {
    e.preventDefault()
    if (!nombres.trim() || !apellidos.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('personas').insert([
      {
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        telefono: telefono.trim() || null,
        etapa,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setNombres('')
    setApellidos('')
    setTelefono('')
    setEtapa('visita')
    onRecargar()
  }

  function empezarEdicion(persona) {
    setEditandoId(persona.id)
    setEditNombres(persona.nombres || '')
    setEditApellidos(persona.apellidos || '')
    setEditTelefono(persona.telefono || '')
    setEditEtapa(persona.etapa || 'visita')
  }

  async function handleGuardarEdicion(e, personaId) {
    e.preventDefault()
    if (!editNombres.trim() || !editApellidos.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('personas')
      .update({
        nombres: editNombres.trim(),
        apellidos: editApellidos.trim(),
        telefono: editTelefono.trim() || null,
        etapa: editEtapa,
      })
      .eq('id', personaId)

    setGuardando(false)
    if (error) return setError(error.message)

    setEditandoId(null)
    onRecargar()
  }

  async function handleCambiarEtapa(personaId, nuevaEtapa) {
    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('personas')
      .update({ etapa: nuevaEtapa })
      .eq('id', personaId)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  async function handleEliminar(personaId, nombreCompleto) {
    const confirmar = window.confirm(
      `¿Eliminar a ${nombreCompleto}? Esta acción no se puede deshacer.`,
    )
    if (!confirmar) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('personas').delete().eq('id', personaId)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  const texto = busqueda.trim().toLowerCase()
  const personasFiltradas = personas.filter((p) => {
    const coincideEtapa = filtroEtapa === 'todas' || p.etapa === filtroEtapa
    const nombreCompleto = `${p.nombres || ''} ${p.apellidos || ''}`.toLowerCase()
    const tel = (p.telefono || '').toLowerCase()
    const coincideTexto = !texto || nombreCompleto.includes(texto) || tel.includes(texto)
    return coincideEtapa && coincideTexto
  })

  const opcionesEtapa = (
    <>
      <option value="visita">Visita</option>
      <option value="en_seguimiento">En seguimiento</option>
      <option value="miembro">Miembro</option>
      <option value="inactivo">Inactivo</option>
    </>
  )

  return (
    <div className={ui.pagina}>
      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="plus" size={18} /> Registrar persona
          </h3>
        </div>
        <form onSubmit={handleAgregar} className={ui.formulario}>
          <label className={ui.campo}>
            Nombres *
            <input
              className={ui.control}
              type="text"
              value={nombres}
              onChange={(e) => setNombres(e.target.value)}
              required
            />
          </label>
          <label className={ui.campo}>
            Apellidos *
            <input
              className={ui.control}
              type="text"
              value={apellidos}
              onChange={(e) => setApellidos(e.target.value)}
              required
            />
          </label>
          <label className={ui.campo}>
            Teléfono
            <input
              className={ui.control}
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
          </label>
          <label className={ui.campo}>
            Etapa
            <select className={ui.control} value={etapa} onChange={(e) => setEtapa(e.target.value)}>
              {opcionesEtapa}
            </select>
          </label>
          <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar persona'}
          </button>
        </form>
      </section>

      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="users" size={18} /> Personas
            <span className={ui.contador}>{personasFiltradas.length}</span>
          </h3>
        </div>

        <div className={ui.filtros}>
          <div className={ui.buscador}>
            <Icon name="search" size={16} />
            <input
              className={ui.control}
              type="search"
              placeholder="Buscar por nombre o teléfono..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              aria-label="Buscar personas"
            />
          </div>
          <select
            className={ui.control}
            value={filtroEtapa}
            onChange={(e) => setFiltroEtapa(e.target.value)}
            aria-label="Filtrar por etapa"
          >
            <option value="todas">Todas las etapas</option>
            <option value="visita">Solo visitas</option>
            <option value="en_seguimiento">En seguimiento</option>
            <option value="miembro">Miembros</option>
            <option value="inactivo">Inactivos</option>
          </select>
        </div>

        {personasFiltradas.length === 0 ? (
          <p className={ui.vacio}>No hay personas que coincidan con la búsqueda.</p>
        ) : (
          <ul className={ui.lista}>
            {personasFiltradas.map((persona) => {
              const nombreCompleto = `${persona.nombres} ${persona.apellidos}`
              return (
                <li key={persona.id} className={ui.item}>
                  {editandoId === persona.id ? (
                    <form
                      onSubmit={(e) => handleGuardarEdicion(e, persona.id)}
                      className={`${ui.formulario} ${ui.edicion}`}
                    >
                      <label className={ui.campo}>
                        Nombres *
                        <input
                          className={ui.control}
                          type="text"
                          value={editNombres}
                          onChange={(e) => setEditNombres(e.target.value)}
                          required
                        />
                      </label>
                      <label className={ui.campo}>
                        Apellidos *
                        <input
                          className={ui.control}
                          type="text"
                          value={editApellidos}
                          onChange={(e) => setEditApellidos(e.target.value)}
                          required
                        />
                      </label>
                      <label className={ui.campo}>
                        Teléfono
                        <input
                          className={ui.control}
                          type="tel"
                          value={editTelefono}
                          onChange={(e) => setEditTelefono(e.target.value)}
                        />
                      </label>
                      <label className={ui.campo}>
                        Etapa
                        <select
                          className={ui.control}
                          value={editEtapa}
                          onChange={(e) => setEditEtapa(e.target.value)}
                        >
                          {opcionesEtapa}
                        </select>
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
                          onClick={() => setEditandoId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className={ui.itemPrincipal}>
                        <span className={ui.avatar} aria-hidden="true">
                          {iniciales(nombreCompleto)}
                        </span>
                        <div className={ui.itemTexto}>
                          <span className={ui.itemTitulo}>{nombreCompleto}</span>
                          <span className={ui.itemMeta}>
                            <span
                              className={`${ui.badge} ${ui[COLOR_ETAPA[persona.etapa] || 'gris']}`}
                            >
                              {humanizar(persona.etapa)}
                            </span>
                            {persona.telefono && <span>{persona.telefono}</span>}
                          </span>
                        </div>
                      </div>
                      <div className={ui.acciones}>
                        <select
                          className={`${ui.control} ${ui.controlPequeno}`}
                          value={persona.etapa}
                          disabled={guardando}
                          onChange={(e) => handleCambiarEtapa(persona.id, e.target.value)}
                          aria-label={`Cambiar etapa de ${nombreCompleto}`}
                        >
                          {opcionesEtapa}
                        </select>
                        <button
                          type="button"
                          className={`${ui.boton} ${ui.pequeno}`}
                          disabled={guardando}
                          onClick={() => empezarEdicion(persona)}
                        >
                          <Icon name="edit" size={14} /> Editar
                        </button>
                        {puedeBorrar && (
                          <button
                            type="button"
                            className={`${ui.boton} ${ui.pequeno} ${ui.peligro}`}
                            disabled={guardando}
                            onClick={() => handleEliminar(persona.id, nombreCompleto)}
                          >
                            <Icon name="trash" size={14} /> Eliminar
                          </button>
                        )}
                      </div>
                    </>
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
