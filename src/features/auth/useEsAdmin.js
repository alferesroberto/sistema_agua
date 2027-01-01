import { useEffect, useState } from 'react';
import { supabase } from '../../shared/lib/supabase';

/** true si la cuenta es admin (para mostrar secciones solo-admin). Mientras verifica o si falla: false. */
export function useEsAdmin() {
  const [esAdmin, setEsAdmin] = useState(false);

  useEffect(() => {
    let vigente = true;
    supabase
      .rpc('es_admin')
      .then(({ data, error }) => {
        if (vigente) setEsAdmin(!error && data === true);
      })
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, []);

  return esAdmin;
}
