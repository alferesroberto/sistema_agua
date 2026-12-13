import { useEffect, useState } from 'react';
import { asegurarPeriodo, cargarPeriodos } from './api';
import { resolverPeriodo, formatearFecha } from './calculo';
import { fijarPeriodo } from '../../shared/lib/config';

const CLAVE_CACHE = 'periodos_lectura_cache';

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CACHE) ?? 'null');
  } catch {
    return null;
  }
}

function guardarCache(periodos) {
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(periodos));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
}

/**
 * Carga el período de lectura desde la base de datos antes de pintar la app, porque todas las
 * consultas dependen de él. Si no hay conexión usa la última copia guardada; si la tabla aún
 * no existe, usa las variables VITE_PERIODO_* y no restringe fechas.
 */
export default function PeriodoGate({ children }) {
  const [estado, setEstado] = useState(null);

  useEffect(() => {
    let vigente = true;

    async function cargar() {
      let periodos = null;
      let sinTabla = false;
      try {
        await asegurarPeriodo();
        periodos = await cargarPeriodos();
        guardarCache(periodos);
      } catch (error) {
        sinTabla = error?.code === '42P01' || error?.code === 'PGRST205';
        if (!sinTabla) periodos = leerCache();
      }

      if (!vigente) return;
      const info = periodos?.length ? resolverPeriodo(periodos) : null;

      if (info?.vigente) {
        fijarPeriodo(info.vigente.mes, info.vigente.anio);
        setEstado({ ...info, controlado: true });
      } else {
        setEstado({ vigente: null, abierto: !periodos?.length, fin: null, proximoInicio: info?.proximoInicio ?? null, controlado: Boolean(periodos?.length) });
      }
    }

    cargar();
    return () => {
      vigente = false;
    };
  }, []);

  if (!estado) return <div className="pantalla-carga">Cargando período de lecturas...</div>;

  return children(estado);
}

export function mensajePeriodo(estado) {
  if (!estado.controlado || estado.abierto) return null;
  if (estado.proximoInicio) {
    return `Las lecturas están cerradas. El próximo período inicia el ${formatearFecha(estado.proximoInicio)}.`;
  }
  return 'Las lecturas están cerradas. Aún no se ha configurado el próximo período.';
}
