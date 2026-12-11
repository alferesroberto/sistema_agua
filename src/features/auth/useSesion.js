import { useEffect, useState } from 'react';
import { obtenerSesion, suscribirSesion } from './authService';

/** undefined = verificando, null = sin sesión, objeto = sesión activa. */
export function useSesion() {
  const [sesion, setSesion] = useState(undefined);

  useEffect(() => {
    let cancelado = false;

    obtenerSesion()
      .then((session) => {
        if (!cancelado) setSesion(session);
      })
      .catch(() => {
        if (!cancelado) setSesion(null);
      });

    const desuscribir = suscribirSesion(setSesion);
    return () => {
      cancelado = true;
      desuscribir();
    };
  }, []);

  return sesion;
}
