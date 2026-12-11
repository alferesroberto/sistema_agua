import { useEffect, useState } from 'react';

const CLAVE = 'sistema_agua_tema';
const VALIDOS = ['sistema', 'claro', 'oscuro'];

export function useTema() {
  const [preferencia, setPreferencia] = useState(() => {
    try {
      const guardado = localStorage.getItem(CLAVE);
      return VALIDOS.includes(guardado) ? guardado : 'sistema';
    } catch {
      return 'sistema';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.tema = preferencia;
    try {
      localStorage.setItem(CLAVE, preferencia);
    } catch {
      /* sin almacenamiento disponible: el tema solo dura la sesión */
    }
  }, [preferencia]);

  return { preferencia, setPreferencia };
}
