import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import LandingPage from '../LandingPage/LandingPage'

// Decide qué mostrar en "/":
// - Sin sesión iniciada → la landing page
// - Con sesión iniciada → lo que pongas adentro (tu panel de inicio)
//
// Uso en App.jsx:
//   <Route path="/" element={<RutaInicio><TuPanelDeInicio /></RutaInicio>} />
export default function RutaInicio({ children }) {
  // undefined = todavía no sabemos si hay sesión
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSession(nuevaSesion)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) return null // un instante mientras se revisa la sesión
  return session ? children : <LandingPage />
}
