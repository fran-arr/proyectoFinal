import { useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon/Icon'
import { humanizar } from '../utils/texto'
import ui from '../styles/modulo.module.css'

export default function FamiliasTab({ personas, familias, puedeBorrar, onRecargar, setError }) {
  const [nombreFamilia, setNombreFamilia] = useState('')
  const [telefonoHogar, setTelefonoHogar] = useState('')
  const [personaId, setPersonaId] = useState('')
  const [familiaId, setFamiliaId] = useState('')
  const [parentesco, setParentesco] = useState('cabeza_hogar')
  const [guardando, setGuardando] = useState(false)

  // Edición de familia
  const [editId, setEditId] = useState(null)
  const [editNombre, setEditNombre] = useState('')
  const [editTelefono, setEditTelefono] = useState('')

  async function handleAgregarFamilia(e) {
    e.preventDefault()
    if (!nombreFamilia.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('familias').insert([
      {
        nombre_familia: nombreFamilia.trim(),
        telefono_hogar: telefonoHogar.trim() || null,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setNombreFamilia('')
    setTelefonoHogar('')
    onRecargar()
  }

  function empezarEdicion(familia) {
    setEditId(familia.id)
    setEditNombre(familia.nombre_familia || '')
    setEditTelefono(familia.telefono_hogar || '')
  }

  async function handleGuardarEdicion(e, id) {
    e.preventDefault()
    if (!editNombre.trim()) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('familias')
      .update({
        nombre_familia: editNombre.trim(),
        telefono_hogar: editTelefono.trim() || null,
      })
      .eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)

    setEditId(null)
    onRecargar()
  }

  async function handleEliminarFamilia(id, nombre) {
    if (!window.confirm(`¿Eliminar la familia "${nombre}"?`)) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('familias').delete().eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  async function handleAsignarFamilia(e) {
    e.preventDefault()
    if (!personaId || !familiaId) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('persona_familia').insert([
      {
        persona_id: Number(personaId),
        familia_id: Number(familiaId),
        parentesco,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setPersonaId('')
    setFamiliaId('')
    setParentesco('cabeza_hogar')
    onRecargar()
  }

  async function handleQuitarIntegrante(idFamilia, idPersona) {
    setGuardando(true)
    setError(null)

    const { error } = await supabase
      .from('persona_familia')
      .delete()
      .eq('familia_id', idFamilia)
      .eq('persona_id', idPersona)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  const NOMBRE_PARENTESCO = {
    cabeza_hogar: 'Cabeza de hogar',
    conyuge: 'Cónyuge',
    hijo: 'Hijo/a',
    otro: 'Otro',
  }

  return (
    <div className={ui.pagina}>
      <div className={ui.dosColumnas}>
        <section className={ui.tarjeta}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="plus" size={18} /> Crear familia
            </h3>
          </div>
          <form onSubmit={handleAgregarFamilia} className={ui.formulario}>
            <label className={ui.campo}>
              Nombre de familia *
              <input
                className={ui.control}
                type="text"
                placeholder="Ej. Familia Pérez Soto"
                value={nombreFamilia}
                onChange={(e) => setNombreFamilia(e.target.value)}
                required
              />
            </label>
            <label className={ui.campo}>
              Teléfono del hogar
              <input
                className={ui.control}
                type="tel"
                value={telefonoHogar}
                onChange={(e) => setTelefonoHogar(e.target.value)}
              />
            </label>
            <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
              {guardando ? 'Guardando...' : 'Crear familia'}
            </button>
          </form>
        </section>

        <section className={ui.tarjeta}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="users" size={18} /> Asignar persona a familia
            </h3>
          </div>
          <form onSubmit={handleAsignarFamilia} className={ui.formulario}>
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
              Familia *
              <select
                className={ui.control}
                value={familiaId}
                onChange={(e) => setFamiliaId(e.target.value)}
                required
              >
                <option value="">Seleccionar...</option>
                {familias.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nombre_familia}
                  </option>
                ))}
              </select>
            </label>
            <label className={ui.campo}>
              Parentesco
              <select
                className={ui.control}
                value={parentesco}
                onChange={(e) => setParentesco(e.target.value)}
              >
                <option value="cabeza_hogar">Cabeza de hogar</option>
                <option value="conyuge">Cónyuge</option>
                <option value="hijo">Hijo/a</option>
                <option value="otro">Otro</option>
              </select>
            </label>
            <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
              Vincular a familia
            </button>
          </form>
        </section>
      </div>

      <section className={ui.tarjeta}>
        <div className={ui.cabeceraTarjeta}>
          <h3 className={ui.tituloTarjeta}>
            <Icon name="heart" size={18} /> Familias e integrantes
            <span className={ui.contador}>{familias.length}</span>
          </h3>
        </div>

        {familias.length === 0 ? (
          <p className={ui.vacio}>Aún no hay familias registradas.</p>
        ) : (
          <ul className={ui.lista}>
            {familias.map((familia) => {
              const integrantes = familia.persona_familia || []
              return (
                <li key={familia.id} className={`${ui.item} ${ui.itemBloque}`}>
                  {editId === familia.id ? (
                    <form
                      onSubmit={(e) => handleGuardarEdicion(e, familia.id)}
                      className={`${ui.formulario} ${ui.edicion}`}
                    >
                      <label className={ui.campo}>
                        Nombre de familia *
                        <input
                          className={ui.control}
                          type="text"
                          value={editNombre}
                          onChange={(e) => setEditNombre(e.target.value)}
                          required
                        />
                      </label>
                      <label className={ui.campo}>
                        Teléfono del hogar
                        <input
                          className={ui.control}
                          type="tel"
                          value={editTelefono}
                          onChange={(e) => setEditTelefono(e.target.value)}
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
                      <div className={ui.itemPrincipal}>
                        <span className={ui.avatar} aria-hidden="true">
                          <Icon name="heart" size={16} />
                        </span>
                        <div className={ui.itemTexto}>
                          <span className={ui.itemTitulo}>{familia.nombre_familia}</span>
                          <span className={ui.itemMeta}>
                            {familia.telefono_hogar && <span>{familia.telefono_hogar}</span>}
                            <span>
                              {integrantes.length}{' '}
                              {integrantes.length === 1 ? 'integrante' : 'integrantes'}
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className={ui.acciones}>
                        <button
                          type="button"
                          className={`${ui.boton} ${ui.pequeno}`}
                          disabled={guardando}
                          onClick={() => empezarEdicion(familia)}
                        >
                          <Icon name="edit" size={14} /> Editar
                        </button>
                        {puedeBorrar && (
                          <button
                            type="button"
                            className={`${ui.boton} ${ui.pequeno} ${ui.peligro}`}
                            disabled={guardando}
                            onClick={() =>
                              handleEliminarFamilia(familia.id, familia.nombre_familia)
                            }
                          >
                            <Icon name="trash" size={14} /> Eliminar
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {integrantes.length > 0 && (
                    <ul className={ui.subLista}>
                      {integrantes.map((rel, idx) => (
                        <li key={`${familia.id}-${rel.personas?.id || idx}`} className={ui.chip}>
                          {rel.personas
                            ? `${rel.personas.nombres} ${rel.personas.apellidos}`
                            : 'Persona'}
                          <small>
                            {NOMBRE_PARENTESCO[rel.parentesco] || humanizar(rel.parentesco)}
                          </small>
                          {rel.personas?.id && (
                            <button
                              type="button"
                              className={ui.chipQuitar}
                              disabled={guardando}
                              onClick={() => handleQuitarIntegrante(familia.id, rel.personas.id)}
                              aria-label={`Quitar a ${rel.personas.nombres} de la familia`}
                              title="Quitar de la familia"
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
