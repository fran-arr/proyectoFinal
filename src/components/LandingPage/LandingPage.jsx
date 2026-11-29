import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './LandingPage.module.css'

// Palabras que rotan en el título principal
const PALABRAS = ['persona', 'familia', 'visita', 'líder']

// Colores de cada etapa en la vista de ejemplo
const ETAPAS = {
  Visita: styles.etapaVisita,
  'En seguimiento': styles.etapaSeguimiento,
  Miembro: styles.etapaMiembro,
}

// Datos de ejemplo para la vista previa de la app (no son datos reales)
const EJEMPLO = [
  { ini: 'AP', nombre: 'Ana Pérez', grupo: 'Primera visita', etapa: 'Visita' },
  { ini: 'JG', nombre: 'Juan Gómez', grupo: 'Célula Los Olivos', etapa: 'En seguimiento' },
  { ini: 'MR', nombre: 'María Ruiz', grupo: 'Ministerio de alabanza', etapa: 'Miembro' },
  { ini: 'LT', nombre: 'Luis Torres', grupo: 'Red de jóvenes', etapa: 'Miembro' },
  { ini: 'SC', nombre: 'Sofía Castro', grupo: 'Primera visita', etapa: 'Visita' },
]

const FUNCIONES = [
  {
    titulo: 'Visitas y seguimiento',
    texto: 'Registra a quienes llegan por primera vez y acompáñalos con llamadas, visitas y notas hasta que se integren.',
  },
  {
    titulo: 'Hoja de vida de cada miembro',
    texto: 'Datos personales, bautismo, fecha de ingreso, etapa y los grupos a los que pertenece, siempre al día.',
  },
  {
    titulo: 'Familias',
    texto: 'Agrupa a las personas por hogar y conoce quién es cabeza de familia, cónyuge o hijo.',
  },
  {
    titulo: 'Células, redes y ministerios',
    texto: 'Crea tus grupos, asigna líderes y miembros, y organízalos en la jerarquía que use tu iglesia.',
  },
  {
    titulo: 'Asistencia',
    texto: 'Registra quién asistió a cada servicio o reunión de célula y detecta a tiempo a quien se está alejando.',
  },
  {
    titulo: 'Roles y permisos',
    texto: 'El pastor ve todo; cada líder ve solo lo suyo. La información de tu congregación queda protegida.',
  },
]

const PASOS = [
  { titulo: 'Llega una visita', texto: 'Se registra en minutos con sus datos de contacto.' },
  { titulo: 'Recibe seguimiento', texto: 'Un líder la acompaña y deja notas de cada contacto.' },
  { titulo: 'Se hace miembro', texto: 'Bautismo, ingreso a una célula y a un ministerio.' },
  { titulo: 'Se convierte en líder', texto: 'Recibe acceso al sistema para cuidar a su propio grupo.' },
]

const PROXIMAMENTE = [
  'Eventos y voluntarios',
  'Registro de niños con entrada y salida',
  'Academia y discipulado',
  'Diezmos y ofrendas',
  'App móvil',
]

function Marca() {
  return (
    <span className={styles.marca}>
      GESTIÓN<span className={styles.acento}>IGLESIA</span>
    </span>
  )
}

export default function LandingPage() {
  const [palabra, setPalabra] = useState(0)

  // Cambia la palabra del título cada 2.4 segundos
  useEffect(() => {
    const timer = setInterval(() => {
      setPalabra((p) => (p + 1) % PALABRAS.length)
    }, 2400)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className={styles.pagina}>
      {/* ---------- Menú superior ---------- */}
      <header className={styles.header}>
        <Link to="/" className={styles.logo}>
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <rect width="34" height="34" rx="9" fill="#0F5F59" />
            <path d="M17 8v18M10 15h14" stroke="#F6F6F2" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <Marca />
        </Link>
        <nav className={styles.nav}>
          <a href="#funciones">Funciones</a>
          <a href="#como">Cómo funciona</a>
          <Link to="/login" className={`${styles.boton} ${styles.botonChico}`}>
            Iniciar sesión
          </Link>
        </nav>
      </header>

      {/* ---------- Portada ---------- */}
      <section className={styles.hero}>
        <div className={styles.heroTexto}>
          <span className={`${styles.etiqueta} ${styles.sube}`}>Para pastores, líderes y equipos</span>
          <h1 className={`${styles.titulo} ${styles.sube}`} style={{ animationDelay: '.1s' }}>
            Conoce y cuida a cada{' '}
            <span className={styles.palabraCaja}>
              {/* key: al cambiar la palabra, React la vuelve a montar y se repite la animación */}
              <span key={palabra} className={styles.palabra}>
                {PALABRAS[palabra]}
              </span>
            </span>{' '}
            de tu iglesia
          </h1>
          <p className={`${styles.lead} ${styles.sube}`} style={{ animationDelay: '.2s' }}>
            Deja atrás los libros y las hojas de Excel. Registra visitas, da seguimiento a los nuevos,
            organiza tus células y ministerios, y lleva la asistencia en un solo lugar, desde cualquier
            dispositivo.
          </p>
          <div className={`${styles.acciones} ${styles.sube}`} style={{ animationDelay: '.3s' }}>
            <Link to="/login" className={styles.boton}>
              Iniciar sesión
            </Link>
            <a href="#funciones" className={`${styles.boton} ${styles.botonClaro}`}>
              Ver funciones
            </a>
          </div>
        </div>

        {/* Vista de ejemplo de la app */}
        <div className={styles.mockup} aria-hidden="true">
          <div className={styles.mockupMenu}>
            <span className={styles.mockupTitulo}>Mi Iglesia</span>
            <span>Inicio</span>
            <span className={styles.mockupActivo}>Personas</span>
            <span>Familias</span>
            <span>Grupos</span>
            <span>Asistencia</span>
          </div>
          <div className={styles.mockupContenido}>
            <div className={styles.mockupCabecera}>
              <strong>Personas</strong>
              <span className={styles.mockupBoton}>+ Nueva visita</span>
            </div>
            <div className={styles.mockupFiltros}>
              <span className={styles.filtroActivo}>Todas</span>
              <span>Visitas</span>
              <span>En seguimiento</span>
              <span>Miembros</span>
            </div>
            {EJEMPLO.map((p, i) => (
              <div key={p.nombre} className={styles.fila} style={{ animationDelay: `${0.6 + i * 0.12}s` }}>
                <span className={styles.avatar}>{p.ini}</span>
                <div className={styles.filaTexto}>
                  <strong>{p.nombre}</strong>
                  <span>{p.grupo}</span>
                </div>
                <span className={`${styles.etapa} ${ETAPAS[p.etapa]}`}>{p.etapa}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Funciones ---------- */}
      <section id="funciones" className={styles.seccionBlanca}>
        <div className={styles.contenedor}>
          <div className={`${styles.encabezado} ${styles.revela}`}>
            <h2 className={styles.h2}>Todo lo que tu iglesia necesita para organizarse</h2>
            <p className={styles.texto}>
              Pensado para el día a día del pastor y sus líderes, sin complicaciones técnicas.
            </p>
          </div>
          <div className={styles.gridFunciones}>
            {FUNCIONES.map((f, i) => (
              <div key={f.titulo} className={`${styles.tarjeta} ${styles.revela}`}>
                <span className={styles.numero}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className={styles.h3}>{f.titulo}</h3>
                <p className={styles.textoChico}>{f.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Cómo funciona ---------- */}
      <section id="como" className={styles.seccion}>
        <div className={styles.contenedor}>
          <h2 className={`${styles.h2} ${styles.revela}`}>Del primer domingo a liderar un grupo</h2>
          <div className={styles.gridPasos}>
            {PASOS.map((p, i) => (
              <div key={p.titulo} className={`${styles.paso} ${styles.revela}`}>
                <span className={styles.pasoNumero}>PASO {i + 1}</span>
                <h3 className={styles.h3}>{p.titulo}</h3>
                <p className={styles.textoChico}>{p.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Próximamente ---------- */}
      <section className={styles.seccionBlanca}>
        <div className={styles.contenedor}>
          <div className={styles.encabezado}>
            <h2 className={styles.h2Chico}>Próximamente</h2>
            <p className={styles.texto}>Estamos construyendo más herramientas para tu iglesia.</p>
          </div>
          <div className={styles.chips}>
            {PROXIMAMENTE.map((item) => (
              <span key={item} className={`${styles.chip} ${styles.revela}`}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Llamado final ---------- */}
      <section className={styles.seccion}>
        <div className={`${styles.cta} ${styles.revela}`}>
          <div className={styles.ctaTexto}>
            <h2 className={styles.ctaTitulo}>¿Listo para organizar tu iglesia?</h2>
            <p className={styles.ctaParrafo}>
              Entra con el correo y la contraseña que te dio el administrador de tu iglesia.
            </p>
          </div>
          <Link to="/login" className={`${styles.boton} ${styles.botonBlanco}`}>
            Iniciar sesión
          </Link>
        </div>
      </section>

      {/* ---------- Pie de página ---------- */}
      <footer className={styles.footer}>
        <div className={styles.footerContenido}>
          <span>
            <strong>
              <Marca />
            </strong>{' '}
            · Sistema de gestión para iglesias
          </span>
          <span>[TU CORREO DE CONTACTO]</span>
        </div>
      </footer>
    </div>
  )
}
