import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cargarControlRegalos, marcarCobroRegalo, marcarEntregaRegalo } from './api';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

/** Resumen y filas del control de regalos para las acometidas activas. */
export function useRegalos(acometidasActivas) {
  const notificar = useNotificar();
  const [controlPorAcometida, setControlPorAcometida] = useState(new Map());
  const [cargando, setCargando] = useState(true);
  const [ocupadoId, setOcupadoId] = useState(null);
  const ultimaPeticion = useRef(0);

  const recargar = useCallback(async () => {
    const numero = ++ultimaPeticion.current;
    try {
      const filas = await cargarControlRegalos();
      if (numero === ultimaPeticion.current) {
        setControlPorAcometida(new Map(filas.map((f) => [f.acometida_id, f])));
      }
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo cargar el control de regalos.'));
    } finally {
      if (numero === ultimaPeticion.current) setCargando(false);
    }
  }, [notificar]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const filas = useMemo(
    () =>
      acometidasActivas.map((a) => {
        const control = controlPorAcometida.get(a.id);
        return {
          ...a,
          cobrado: Boolean(control?.cobrado),
          fecha_cobro: control?.fecha_cobro ?? null,
          entregado: Boolean(control?.entregado),
          fecha_entrega: control?.fecha_entrega ?? null
        };
      }),
    [acometidasActivas, controlPorAcometida]
  );

  const resumen = useMemo(() => {
    const cobrados = filas.filter((f) => f.cobrado).length;
    const entregados = filas.filter((f) => f.entregado).length;
    return {
      total: filas.length,
      cobrados,
      entregados,
      porEntregar: cobrados - entregados,
      sinCobro: filas.length - cobrados
    };
  }, [filas]);

  // Ejecuta una acción sobre una acometida y recarga; evita dobles toques con ocupadoId.
  async function ejecutar(acometidaId, accion, mensajeExito, mensajeError) {
    if (ocupadoId !== null) return;
    setOcupadoId(acometidaId);
    try {
      await accion();
      await recargar();
      notificar.exito(mensajeExito);
    } catch (error) {
      notificar.error(mensajeDeError(error, mensajeError));
      await recargar();
    } finally {
      setOcupadoId(null);
    }
  }

  const marcarCobro = (fila, cobrado) =>
    ejecutar(
      fila.id,
      () => marcarCobroRegalo(fila.id, cobrado),
      cobrado ? 'Cobro registrado.' : 'Cobro quitado.',
      'No se pudo actualizar el cobro.'
    );

  const marcarEntrega = (fila) =>
    ejecutar(
      fila.id,
      () => marcarEntregaRegalo(fila.id, true),
      'Entrega registrada.',
      'No se pudo registrar la entrega.'
    );

  return { filas, resumen, cargando, ocupadoId, marcarCobro, marcarEntrega };
}
