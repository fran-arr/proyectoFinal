import { useState } from 'react'
import Icon from '../Icon/Icon'
import styles from './CampoClave.module.css'

// Campo de contraseña con botón para mostrar u ocultar lo escrito.
// Acepta las mismas props que un <input> (value, onChange, autoComplete, etc.).
export default function CampoClave({ className = '', ...propsInput }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={styles.contenedor}>
      <input
        {...propsInput}
        type={visible ? 'text' : 'password'}
        className={`${className} ${styles.input}`}
      />
      <button
        type="button"
        className={styles.boton}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </div>
  )
}
