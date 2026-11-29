import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon/Icon'
import { humanizar } from '../utils/texto'
import { formatearFechaCorta, obtenerHoyClave } from '../utils/fechas'
import ui from '../styles/modulo.module.css'

export default function ReunionesTab({ personas, reuniones, puedeBorrar, onRecargar, setError }) {
  const [titulo, setTitulo] = useState('')
  const [categoria, setCategoria] = useState('servicio_regular')
  const [fecha, setFecha] = useState(obtenerHoyClave)
  const [lugar, setLugar] = useState('')
  const [reunionId, setReunionId] = useState('')
  const [personaId, setPersonaId] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Edición de reunión
  const [editId, setEditId] = useState(null)
  const [editTitulo, setEditTitulo] = useState('')
  const [editCategoria, setEditCategoria] = useState('servicio_regular')
  const [editFecha, setEditFecha] = useState('')
  const [editLugar, setEditLugar] = useState('')

  async function handleAgregarReunion(e) {
    e.preventDefault()
    if (!titulo.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('reuniones').insert([
      {
        titulo: titulo.trim(),
        categoria,
        fecha: fecha || obtenerHoyClave(),
        lugar: lugar.trim() || null,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setTitulo('')
    setCategoria('servicio_regular')
    setLugar('')
    onRecargar()
  }

  function empezarEdicion(reunion) {
    setEditId(reunion.id)
    setEditTitulo(reunion.titulo || '')
    setEditCategoria(reunion.categoria || 'servicio_regular')
    setEditFecha(reunion.fecha || '')
    setEditLugar(reunion.lugar || '')
  }

  async function handleGuardarEdicion(e, id) {
    e.preventDefault()
    if (!editTitulo.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('reuniones')
      .update({
        titulo: editTitulo.trim(),
        categoria: editCategoria,
        fecha: editFecha || obtenerHoyClave(),
        lugar: editLugar.trim() || null,
      })
      .eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)

    setEditId(null)
    onRecargar()
  }

  async function handleEliminarReunion(id, tituloReunion) {
    if (!window.confirm(`¿Eliminar la reunión "${tituloReunion}"?`)) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('reuniones').delete().eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  async function handleRegistrarAsistencia(e) {
    e.preventDefault()
    if (!reunionId || !personaId) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('asistencias').insert([
      {
        reunion_id: Number(reunionId),
        persona_id: Number(personaId),
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setPersonaId('')
    onRecargar()
  }

  const opcionesCategoria = (
    <>
      <option value="servicio_regular">Servicio regular</option>
      <option value="evento_especial">Evento especial</option>
      <option value="bautismo">Bautismo</option>
    </>
  )
  const COLOR_CATEGORIA = { servicio_regular: 'verde', evento_especial: 'morado', bautismo: 'azul' }

  return (
    <div className={ui.pagina}>
      <div className={ui.dosColumnas}>
        <section className={ui.tarjeta}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="plus" size={18} /> Crear reunión o evento
            </h3>
          </div>
          <form onSubmit={handleAgregarReunion} className={ui.formulario}>
            <label className={ui.campo}>
              Título *
              <input
                className={ui.control}
                type="text"
                placeholder="Ej. Culto dominical"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                required
              />
            </label>
            <label className={ui.campo}>
              Categoría
              <select
                className={ui.control}
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              >
                {opcionesCategoria}
              </select>
            </label>
            <label className={ui.campo}>
              Fecha
              <input
                className={ui.control}
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
            </label>
            <label className={ui.campo}>
              Lugar
              <input
                className={ui.control}
                type="text"
                value={lugar}
                onChange={(e) => setLugar(e.target.value)}
              />
            </label>
            <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
              {guardando ? 'Guardando...' : 'Crear reunión'}
            </button>
          </form>
        </section>

        <section className={ui.tarjeta}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="clipboard" size={18} /> Registrar asistencia
            </h3>
          </div>
          <form onSubmit={handleRegistrarAsistencia} className={ui.formulario}>
            <label className={ui.campo}>
              Reunión *
              <select
                className={ui.control}
                value={reunionId}
                onChange={(e) => setReunionId(e.target.value)}
                required
              >
                <option value="">Seleccionar...</option>
                {reuniones.map((r) => (
                  <option key={r.id} value={r.id}>
                    {formatearFechaCorta(r.fecha)} — {r.titulo}
                  </option>
                ))}
              </select>
            </label>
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
            <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
              Marcar asistencia
            </button>
          </form>
        </section>
      </div>

      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="calendar" size={18} /> Reuniones y asistentes
            <span className={ui.contador}>{reuniones.length}</span>
          </h3>
        </div>

        {reuniones.length === 0 ? (
          <p className={ui.vacio}>Aún no hay reuniones registradas.</p>
        ) : (
          <ul className={ui.lista}>
            {reuniones.map((reunion) => {
              const asistentes = reunion.asistencias || []
              return (
                <li key={reunion.id} className={`${ui.item} ${ui.itemBloque}`}>
                  {editId === reunion.id ? (
                    <form
                      onSubmit={(e) => handleGuardarEdicion(e, reunion.id)}
                      className={`${ui.formulario} ${ui.edicion}`}
                    >
                      <label className={ui.campo}>
                        Título *
                        <input
                          className={ui.control}
                          type="text"
                          value={editTitulo}
                          onChange={(e) => setEditTitulo(e.target.value)}
                          required
                        />
                      </label>
                      <label className={ui.campo}>
                        Categoría
                        <select
                          className={ui.control}
                          value={editCategoria}
                          onChange={(e) => setEditCategoria(e.target.value)}
                        >
                          {opcionesCategoria}
                        </select>
                      </label>
                      <label className={ui.campo}>
                        Fecha
                        <input
                          className={ui.control}
                          type="date"
                          value={editFecha}
                          onChange={(e) => setEditFecha(e.target.value)}
                        />
                      </label>
                      <label className={ui.campo}>
                        Lugar
                        <input
                          className={ui.control}
                          type="text"
                          value={editLugar}
                          onChange={(e) => setEditLugar(e.target.value)}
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
                        <button type="button" className={ui.boton} onClick={() => setEditId(null)}>
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className={ui.filaItem}>
                      <div className={ui.itemTexto}>
                        <span className={ui.itemTitulo}>{reunion.titulo}</span>
                        <span className={ui.itemMeta}>
                          <span>{formatearFechaCorta(reunion.fecha)}</span>
                          <span
                            className={`${ui.badge} ${ui[COLOR_CATEGORIA[reunion.categoria] || 'gris']}`}
                          >
                            {humanizar(reunion.categoria)}
                          </span>
                          {reunion.lugar && <span>{reunion.lugar}</span>}
                          <span>
                            {asistentes.length}{' '}
                            {asistentes.length === 1 ? 'asistente' : 'asistentes'}
                          </span>
                        </span>
                      </div>
                      <div className={ui.acciones}>
                        <button
                          type="button"
                          className={`${ui.boton} ${ui.pequeno}`}
                          disabled={guardando}
                          onClick={() => empezarEdicion(reunion)}
                        >
                          <Icon name="edit" size={14} /> Editar
                        </button>
                        {puedeBorrar && (
                          <button
                            type="button"
                            className={`${ui.boton} ${ui.pequeno} ${ui.peligro}`}
                            disabled={guardando}
                            onClick={() => handleEliminarReunion(reunion.id, reunion.titulo)}
                          >
                            <Icon name="trash" size={14} /> Eliminar
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {asistentes.length > 0 && (
                    <ul className={ui.subLista}>
                      {asistentes.map((asis, idx) => (
                        <li key={`${reunion.id}-${asis.personas?.id || idx}`} className={ui.chip}>
                          {asis.personas
                            ? `${asis.personas.nombres} ${asis.personas.apellidos}`
                            : 'Persona'}
                          {asis.personas?.etapa && <small>{humanizar(asis.personas.etapa)}</small>}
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
