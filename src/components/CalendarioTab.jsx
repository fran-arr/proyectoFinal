import { useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import Icon from './Icon/Icon'
import { humanizar } from '../utils/texto'
import ui from '../styles/modulo.module.css'
import cal from './CalendarioTab.module.css'
import {
  DIAS_SEMANA,
  MESES,
  agruparPorFecha,
  construirCeldasMes,
  formatearFechaLarga,
  obtenerHoyClave,
} from '../utils/fechas'

export default function CalendarioTab({
  reuniones,
  puedeEditar = true,
  puedeBorrar,
  onRecargar,
  setError,
}) {
  const [hoyClave] = useState(obtenerHoyClave)

  const [anioActual, setAnioActual] = useState(() => Number(hoyClave.slice(0, 4)))
  const [mesActual, setMesActual] = useState(() => Number(hoyClave.slice(5, 7)) - 1)
  const [fechaSeleccionada, setFechaSeleccionada] = useState(hoyClave)
  const [filtroCategoria, setFiltroCategoria] = useState('todas')

  // Formulario rápido para crear evento puntual en la fecha seleccionada
  const [titulo, setTitulo] = useState('')
  const [categoria, setCategoria] = useState('servicio_regular')
  const [lugar, setLugar] = useState('')
  const [notas, setNotas] = useState('')
  const [guardando, setGuardando] = useState(false)

  const reunionesFiltradas = useMemo(() => {
    if (filtroCategoria === 'todas') return reuniones
    return reuniones.filter((r) => r.categoria === filtroCategoria)
  }, [reuniones, filtroCategoria])

  const eventosPorFecha = useMemo(() => agruparPorFecha(reunionesFiltradas), [reunionesFiltradas])

  const celdasCalendario = useMemo(
    () => construirCeldasMes(anioActual, mesActual),
    [anioActual, mesActual],
  )

  function irMesAnterior() {
    if (mesActual === 0) {
      setMesActual(11)
      setAnioActual((prev) => prev - 1)
    } else {
      setMesActual((prev) => prev - 1)
    }
  }

  function irMesSiguiente() {
    if (mesActual === 11) {
      setMesActual(0)
      setAnioActual((prev) => prev + 1)
    } else {
      setMesActual((prev) => prev + 1)
    }
  }

  function irAHoy() {
    setAnioActual(Number(hoyClave.slice(0, 4)))
    setMesActual(Number(hoyClave.slice(5, 7)) - 1)
    setFechaSeleccionada(hoyClave)
  }

  async function handleCrearEvento(e) {
    e.preventDefault()
    if (!titulo.trim() || !fechaSeleccionada) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('reuniones').insert([
      {
        titulo: titulo.trim(),
        categoria,
        fecha: fechaSeleccionada,
        lugar: lugar.trim() || null,
        notas: notas.trim() || null,
      },
    ])

    setGuardando(false)
    if (error) return setError(error.message)

    setTitulo('')
    setCategoria('servicio_regular')
    setLugar('')
    setNotas('')
    onRecargar()
  }

  async function handleEliminarEvento(id, tituloEvento) {
    if (!window.confirm(`¿Eliminar el evento "${tituloEvento}"?`)) return

    setGuardando(true)
    setError(null)

    const { error } = await supabase.from('reuniones').delete().eq('id', id)

    setGuardando(false)
    if (error) return setError(error.message)
    onRecargar()
  }

  const eventosDelDia = eventosPorFecha[fechaSeleccionada] || []

  const COLOR_CATEGORIA = { servicio_regular: 'verde', evento_especial: 'morado', bautismo: 'azul' }

  return (
    <div className={ui.pagina}>
      <section className={ui.tarjeta}>
        <div className={cal.barra}>
          <div className={cal.navegacion}>
            <button
              type="button"
              className={`${ui.boton} ${ui.pequeno}`}
              onClick={irMesAnterior}
              aria-label="Mes anterior"
            >
              <Icon name="chevronLeft" size={16} />
            </button>
            <h3 className={cal.mes}>
              {MESES[mesActual]} {anioActual}
            </h3>
            <button
              type="button"
              className={`${ui.boton} ${ui.pequeno}`}
              onClick={irMesSiguiente}
              aria-label="Mes siguiente"
            >
              <Icon name="chevronRight" size={16} />
            </button>
            <button type="button" className={`${ui.boton} ${ui.pequeno}`} onClick={irAHoy}>
              Hoy
            </button>
          </div>

          <select
            className={`${ui.control} ${cal.filtro}`}
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            aria-label="Filtrar por categoría"
          >
            <option value="todas">Todas las categorías</option>
            <option value="servicio_regular">Servicio regular</option>
            <option value="evento_especial">Evento especial</option>
            <option value="bautismo">Bautismo</option>
          </select>
        </div>

        {/* Encabezados de días */}
        <div className={cal.grilla}>
          {DIAS_SEMANA.map((dia) => (
            <span key={dia} className={cal.diaSemana}>
              {dia}
            </span>
          ))}

          {/* Cuadrícula mensual */}
          {celdasCalendario.map((celda, idx) => {
            if (!celda) return <span key={`vacio-${idx}`} className={cal.vacia} />

            const eventosDia = eventosPorFecha[celda.clave] || []
            const clases = [
              cal.dia,
              celda.clave === hoyClave && cal.hoy,
              celda.clave === fechaSeleccionada && cal.seleccionado,
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <button
                key={celda.clave}
                type="button"
                className={clases}
                onClick={() => setFechaSeleccionada(celda.clave)}
                aria-pressed={celda.clave === fechaSeleccionada}
                aria-label={`${celda.dia} de ${MESES[mesActual]}${
                  eventosDia.length ? `, ${eventosDia.length} evento(s)` : ''
                }`}
              >
                <span className={cal.numero}>{celda.dia}</span>
                <span className={cal.eventos}>
                  {eventosDia.slice(0, 2).map((ev) => (
                    <span
                      key={ev.id}
                      className={`${cal.evento} ${ui[COLOR_CATEGORIA[ev.categoria] || 'gris']}`}
                    >
                      {ev.titulo}
                    </span>
                  ))}
                  {eventosDia.length > 2 && (
                    <span className={cal.mas}>+{eventosDia.length - 2} más</span>
                  )}
                </span>
                {eventosDia.length > 0 && <span className={cal.punto} aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </section>

      <div className={ui.dosColumnas}>
        {/* Detalle del día seleccionado */}
        <section className={ui.tarjeta}>
          <div className={ui.cabeceraTarjeta}>
            <h3 className={ui.tituloTarjeta}>
              <Icon name="calendar" size={18} /> {formatearFechaLarga(fechaSeleccionada)}
              <span className={ui.contador}>{eventosDelDia.length}</span>
            </h3>
          </div>

          {eventosDelDia.length === 0 ? (
            <p className={ui.vacio}>No hay eventos registrados en esta fecha.</p>
          ) : (
            <ul className={ui.lista}>
              {eventosDelDia.map((ev) => (
                <li key={ev.id} className={ui.item}>
                  <div className={ui.itemTexto}>
                    <span className={ui.itemTitulo}>{ev.titulo}</span>
                    <span className={ui.itemMeta}>
                      <span
                        className={`${ui.badge} ${ui[COLOR_CATEGORIA[ev.categoria] || 'gris']}`}
                      >
                        {humanizar(ev.categoria)}
                      </span>
                      {ev.lugar && <span>{ev.lugar}</span>}
                      {ev.asistencias && (
                        <span>
                          {ev.asistencias.length}{' '}
                          {ev.asistencias.length === 1 ? 'asistente' : 'asistentes'}
                        </span>
                      )}
                    </span>
                    {ev.notas && <p className={ui.notas}>“{ev.notas}”</p>}
                  </div>
                  {puedeBorrar && (
                    <button
                      type="button"
                      className={`${ui.boton} ${ui.pequeno} ${ui.peligro}`}
                      disabled={guardando}
                      onClick={() => handleEliminarEvento(ev.id, ev.titulo)}
                    >
                      <Icon name="trash" size={14} /> Eliminar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Alta rápida en la fecha seleccionada (solo equipo; los miembros solo ven) */}
        {puedeEditar && (
          <section className={ui.tarjeta}>
            <div className={ui.cabeceraTarjeta}>
              <h3 className={ui.tituloTarjeta}>
                <Icon name="plus" size={18} /> Nuevo evento
              </h3>
            </div>
            <p className={ui.ayuda}>Fecha: {formatearFechaLarga(fechaSeleccionada)}</p>
            <form onSubmit={handleCrearEvento} className={ui.formulario}>
              <label className={ui.campo}>
                Título *
                <input
                  className={ui.control}
                  type="text"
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
                  <option value="servicio_regular">Servicio regular</option>
                  <option value="evento_especial">Evento especial</option>
                  <option value="bautismo">Bautismo</option>
                </select>
              </label>
              <label className={ui.campo}>
                Lugar
                <input
                  className={ui.control}
                  type="text"
                  placeholder="Ej. Auditorio"
                  value={lugar}
                  onChange={(e) => setLugar(e.target.value)}
                />
              </label>
              <label className={`${ui.campo} ${ui.campoAncho}`}>
                Notas
                <textarea
                  className={ui.control}
                  rows={2}
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                />
              </label>
              <button type="submit" className={`${ui.boton} ${ui.primario}`} disabled={guardando}>
                {guardando ? 'Guardando...' : 'Agregar al calendario'}
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  )
}
