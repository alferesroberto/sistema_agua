import { useCallback, useEffect, useRef, useState } from 'react';
import { descartarPendiente, listarPendientes, reactivarPendiente, sincronizarCola } from './colaLecturas';
import { useNotificar } from '../../shared/ui/useNotificar';

const REINTENTO_MS = 45000;

/** Estado de la cola de lecturas guardadas en el teléfono y su envío automático. */
export function useColaLecturas({ alSincronizar }) {
  const notificar = useNotificar();
  const [pendientes, setPendientes] = useState([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [enLinea, setEnLinea] = useState(() => navigator.onLine);
  const enCurso = useRef(false);

  const refrescar = useCallback(async () => {
    try {
      setPendientes(await listarPendientes());
    } catch (error) {
      console.error(error);
    }
  }, []);

  const sincronizar = useCallback(async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    setSincronizando(true);

    try {
      const resultado = await sincronizarCola();

      if (resultado.enviadas + resultado.duplicadas > 0) {
        // Primero se actualiza el padrón con lo ya enviado y luego se quita el aviso local.
        await alSincronizar();
        if (resultado.enviadas > 0) {
          notificar.exito(`${resultado.enviadas} lectura(s) enviada(s).`);
        }
      }
      if (resultado.sinSesion) notificar.error('Tu sesión venció. Vuelve a iniciar sesión para enviar las lecturas guardadas.');
      if (resultado.conError > 0) notificar.error(`${resultado.conError} lectura(s) no se pudieron enviar. Revísalas en el aviso amarillo.`);
    } catch (error) {
      console.error(error);
    } finally {
      await refrescar();
      enCurso.current = false;
      setSincronizando(false);
    }
  }, [alSincronizar, notificar, refrescar]);

  const reintentar = useCallback(
    async (id) => {
      await reactivarPendiente(id);
      await refrescar();
      sincronizar();
    },
    [refrescar, sincronizar]
  );

  const descartar = useCallback(
    async (id) => {
      await descartarPendiente(id);
      await refrescar();
    },
    [refrescar]
  );

  // Al abrir la app: cargar lo guardado e intentar enviarlo.
  useEffect(() => {
    refrescar().then(() => sincronizar());
  }, [refrescar, sincronizar]);

  // Al recuperar la señal se envía solo.
  useEffect(() => {
    function alVolver() {
      setEnLinea(true);
      sincronizar();
    }
    function alPerder() {
      setEnLinea(false);
    }
    window.addEventListener('online', alVolver);
    window.addEventListener('offline', alPerder);
    return () => {
      window.removeEventListener('online', alVolver);
      window.removeEventListener('offline', alPerder);
    };
  }, [sincronizar]);

  // Con lecturas pendientes y señal, reintenta cada 45 s (por si "online" no avisó o el servidor tardó).
  const hayPorEnviar = pendientes.some((p) => p.estado !== 'error');
  useEffect(() => {
    if (!hayPorEnviar || !enLinea) return undefined;
    const reloj = setInterval(sincronizar, REINTENTO_MS);
    return () => clearInterval(reloj);
  }, [hayPorEnviar, enLinea, sincronizar]);

  return { pendientes, sincronizando, enLinea, refrescar, sincronizar, reintentar, descartar };
}
