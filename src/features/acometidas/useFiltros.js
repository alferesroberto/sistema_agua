import { useMemo, useState } from 'react';
import { filtrarAcometidas } from './padron';

/** Filtro por zona + búsqueda, y las listas derivadas que usa la vista de ruta y el mapa. */
export function useFiltros(acometidas) {
  const [filtroZona, setFiltroZona] = useState('TODAS');
  const [busqueda, setBusqueda] = useState('');

  const listas = useMemo(() => {
    const filtradas = filtrarAcometidas(acometidas, filtroZona, busqueda);
    const enRuta = filtradas.filter((a) => a.activo !== false);

    return {
      enRuta,
      pendientes: enRuta.filter((a) => !a.lectura_periodo),
      leidas: enRuta.filter((a) => a.lectura_periodo),
      inactivas: filtradas.filter((a) => a.activo === false)
    };
  }, [acometidas, filtroZona, busqueda]);

  return { filtroZona, setFiltroZona, busqueda, setBusqueda, listas };
}
