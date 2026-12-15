import { useCallback, useEffect, useMemo, useState } from 'react';
import { cargarMora } from './api';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

/** Mora por acometida unida al padrón (nombre, zona, caserío). */
export function useMora(acometidas) {
  const notificar = useNotificar();
  const [datos, setDatos] = useState({ filas: [], mesesCorte: 4 });
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    try {
      setDatos(await cargarMora());
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo cargar la mora.'));
    } finally {
      setCargando(false);
    }
  }, [notificar]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const filas = useMemo(() => {
    const porId = new Map(acometidas.map((a) => [a.id, a]));
    return datos.filas
      .map((m) => ({
        ...m,
        meses_mora: Number(m.meses_mora),
        saldo_actual: Number(m.saldo_actual ?? 0),
        acometida: porId.get(m.acometida_id) ?? null
      }))
      .filter((m) => m.acometida)
      .sort((a, b) => b.meses_mora - a.meses_mora || b.saldo_actual - a.saldo_actual);
  }, [datos.filas, acometidas]);

  return { filas, mesesCorte: datos.mesesCorte, cargando, recargar };
}
