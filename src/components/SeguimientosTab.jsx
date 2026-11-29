import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon/Icon'
import { humanizar, iniciales } from '../utils/texto'
import { formatearFechaCorta, obtenerHoyClave } from '../utils/fechas'
import ui from '../styles/modulo.module.css'

export default function SeguimientosTab({
  personas,
  seguimientos,
  puedeBorrar,
  onRecargar,
  setError,
}) {
  const [personaId, setPersonaId] = useState('')
  const [liderId, setLiderId] = useState('')
  const [tipo, setTipo] = useState('llamada')
  const [resultado, setResultado] = useState('contactado')
  const [fechaContacto, setFechaContacto] = useState(obtenerHoyClave)
  const [notas, setNotas] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Edición de seguimiento
  const [editId, setEditId] = useState(null)
  const [editTipo, setEditTipo] = useState('llamada')
  const [editResultado, setEditResultado] = useState('contactado')
  const [editFecha, setEditFecha] = useState('')
  const [editNotas, setEditNotas] = useState('')

  async function handleAgregar(e) {
    e.preventDefault()
    if (!personaId) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('seguimientos').insert([
      {
        persona_id: Number(personaId),
        lider_id: liderId ? Number(liderId) : null,
        fecha_contacto: fechaContacto || obtenerHoyClave(),
        tipo,
        resultado,
        notas: notas.trim() || null,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setPersonaId('')
    setLiderId('')
    setTipo('llamada')
    setResultado('contactado')
    setNotas('')
    onRecargar()
  }

  function empezarEdicion(seg) {
    setEditId(seg.id)
    setEditTipo(seg.tipo || 'llamada')
    setEditResultado(seg.resultado || 'contactado')
    setEditFecha(seg.fecha_contacto || '')
    setEditNotas(seg.notas || '')
  }

  async function handleGuardarEdicion(e, id) {
    e.preventDefault()
    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('seguimientos')
      .update({
        tipo: editTipo,
        resultado: editResultado,
        fecha_contacto: editFecha || obtenerHoyClave(),
        notas: editNotas.trim() || null,
      })
      .eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)

    setEditId(null)
    onRecargar()
  }

  async function handleEliminar(id, nombrePersona) {
    if (!window.confirm(`¿Eliminar el seguimiento de ${nombrePersona}?`)) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('seguimientos').delete().eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  const opcionesTipo = (
    <>
      <option value="llamada">Llamada</option>
      <option value="visita_hogar">Visita al hogar</option>
      <option value="mensaje">Mensaje</option>
      <option value="reunion">Reunión</option>
    </>
  )
  const opcionesResultado = (
    <>
      <option value="contactado">Contactado</option>
      <option value="sin_respuesta">Sin respuesta</option>
      <option value="reprogramado">Reprogramado</option>
      <option value="completado">Completado</option>
    </>
  )
  const COLOR_RESULTADO = {
    completado: 'verde',
    contactado: 'azul',
    reprogramado: 'amarillo',
    sin_respuesta: 'rojo',
  }

  return (
    <div className={ui.pagina}>
      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="plus" size={18} /> Registrar seguimiento pastoral
          </h3>
        </div>
        <form onSubmit={handleAgregar} className={ui.formulario}>
          <label className={ui.campo}>
            Persona a seguir *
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
            Líder / responsable
            <select
              className={ui.control}
              value={liderId}
              onChange={(e) => setLiderId(e.target.value)}
            >
              <option value="">Sin asignar</option>
              {personas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombres} {p.apellidos}
                </option>
              ))}
            </select>
          </label>
          <label className={ui.campo}>
            Tipo de contacto
            <select className={ui.control} value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {opcionesTipo}
            </select>
          </label>
          <label className={ui.campo}>
            Resultado
            <select
              className={ui.control}
              value={resultado}
              onChange={(e) => setResultado(e.target.value)}
            >
              {opcionesResultado}
            </select>
          </label>
          <label className={ui.campo}>
            Fecha
            <input
              className={ui.control}
              type="date"
              value={fechaContacto}
              onChange={(e) => setFechaContacto(e.target.value)}
            />
          </label>
          <label className={`${ui.campo} ${ui.campoAncho}`}>
            Notas del contacto
            <textarea
              className={ui.control}
              rows={2}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </label>
          <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Registrar seguimiento'}
          </button>
        </form>
      </section>

      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="message" size={18} /> Historial de seguimientos
            <span className={ui.contador}>{seguimientos.length}</span>
          </h3>
        </div>

        {seguimientos.length === 0 ? (
          <p className={ui.vacio}>Aún no hay seguimientos registrados.</p>
        ) : (
          <ul className={ui.lista}>
            {seguimientos.map((seg) => {
              const nombrePersona = seg.persona
                ? `${seg.persona.nombres} ${seg.persona.apellidos}`
                : 'Persona'

              return (
                <li key={seg.id} className={ui.item}>
                  {editId === seg.id ? (
                    <form
                      onSubmit={(e) => handleGuardarEdicion(e, seg.id)}
                      className={`${ui.formulario} ${ui.edicion}`}
                    >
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
                        Resultado
                        <select
                          className={ui.control}
                          value={editResultado}
                          onChange={(e) => setEditResultado(e.target.value)}
                        >
                          {opcionesResultado}
                        </select>
                      </label>
                      <label className={`${ui.campo} ${ui.campoAncho}`}>
                        Notas
                        <textarea
                          className={ui.control}
                          rows={2}
                          value={editNotas}
                          onChange={(e) => setEditNotas(e.target.value)}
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
                    <>
                      <div className={ui.itemPrincipal}>
                        <span className={ui.avatar} aria-hidden="true">
                          {iniciales(nombrePersona)}
                        </span>
                        <div className={ui.itemTexto}>
                          <span className={ui.itemTitulo}>{nombrePersona}</span>
                          <span className={ui.itemMeta}>
                            <span>{formatearFechaCorta(seg.fecha_contacto)}</span>
                            <span className={`${ui.badge} ${ui.gris}`}>{humanizar(seg.tipo)}</span>
                            <span
                              className={`${ui.badge} ${ui[COLOR_RESULTADO[seg.resultado] || 'gris']}`}
                            >
                              {humanizar(seg.resultado)}
                            </span>
                            {seg.lider && (
                              <span>
                                Responsable: {seg.lider.nombres} {seg.lider.apellidos}
                              </span>
                            )}
                          </span>
                          {seg.notas && <p className={ui.notas}>“{seg.notas}”</p>}
                        </div>
                      </div>
                      <div className={ui.acciones}>
                        <button
                          type="button"
                          className={`${ui.boton} ${ui.pequeno}`}
                          disabled={guardando}
                          onClick={() => empezarEdicion(seg)}
                        >
                          <Icon name="edit" size={14} /> Editar
                        </button>
                        {puedeBorrar && (
                          <button
                            type="button"
                            className={`${ui.boton} ${ui.pequeno} ${ui.peligro}`}
                            disabled={guardando}
                            onClick={() => handleEliminar(seg.id, nombrePersona)}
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
