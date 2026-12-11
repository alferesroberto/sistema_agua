import { useCallback, useEffect, useRef, useState } from 'react';
import { cargarPadron } from './api';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

const VACIO = { zonas: [], caserios: [], acometidas: [] };

/** Carga el padrón (zonas, caseríos, acometidas y lecturas del período) y permite recargarlo. */
export function usePadron() {
  const notificar = useNotificar();
  const [datos, setDatos] = useState(VACIO);
  const [cargando, setCargando] = useState(true);
  const ultimaPeticion = useRef(0);

  const recargar = useCallback(
    async ({ silencioso = true } = {}) => {
      const numero = ++ultimaPeticion.current;
      if (!silencioso) setCargando(true);

      try {
        const nuevos = await cargarPadron();
        // Si mientras tanto se pidió otra recarga, esta respuesta ya quedó vieja.
        if (numero === ultimaPeticion.current) setDatos(nuevos);
      } catch (error) {
        notificar.error(mensajeDeError(error, 'No se pudieron cargar los datos. Revisa tu conexión.'));
      } finally {
        if (numero === ultimaPeticion.current) setCargando(false);
      }
    },
    [notificar]
  );

  // `cargando` ya arranca en true, así que la primera carga no necesita volver a activarlo.
  useEffect(() => {
    recargar();
  }, [recargar]);

  return { ...datos, cargando, recargar };
}
