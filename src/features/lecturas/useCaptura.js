import { useEffect, useState } from 'react';
import { encolarLectura } from './colaLecturas';
import { prepararFoto } from '../../shared/utils/imagen';
import { mensajeDeError } from '../../shared/lib/errores';
import { useGps } from '../../shared/hooks/useGps';
import { useNotificar } from '../../shared/ui/useNotificar';

/**
 * Estado y guardado del formulario de captura de una lectura.
 * Se llama dentro del componente de captura: como éste se monta solo mientras hay una
 * acometida abierta, el formulario arranca limpio cada vez, sin código de reinicio.
 */
export function useCaptura(acometida, { onGuardado }) {
  const notificar = useNotificar();

  const tieneUbicacion = Boolean(acometida.latitud && acometida.longitud);
  const gps = useGps(
    tieneUbicacion
      ? { lat: acometida.latitud, lng: acometida.longitud, precision: acometida.precision_gps ?? null }
      : null
  );

  const [lectura, setLectura] = useState('');
  const [estadoMedidor, setEstadoMedidor] = useState(acometida.estado_medidor || 'BUENO');
  const [requiereAtencion, setRequiereAtencion] = useState(false);
  const [observaciones, setObservaciones] = useState('');
  const [foto1, setFoto1] = useState(null);
  const [foto2, setFoto2] = useState(null);
  const [actualizarGps, setActualizarGps] = useState(!tieneUbicacion);
  const [guardando, setGuardando] = useState(false);

  // Primera lectura sin ubicación guardada: pide el GPS al abrir.
  useEffect(() => {
    if (!tieneUbicacion) gps.capturar();
  }, [tieneUbicacion, gps.capturar]);

  const base = Number(acometida.lectura_base) || 0;
  const lecturaNumero = lectura === '' ? NaN : parseFloat(lectura);
  const consumo = Number.isFinite(lecturaNumero) ? lecturaNumero - base : null;
  const menorQueBase = consumo !== null && consumo < 0;

  function cambiarActualizarGps(activo) {
    setActualizarGps(activo);
    if (activo) gps.capturar();
  }

  async function guardar(e) {
    e.preventDefault();
    if (guardando || !Number.isFinite(lecturaNumero)) return;

    if (lecturaNumero < 0) {
      notificar.error('La lectura no puede ser negativa.');
      return;
    }

    if (menorQueBase && !requiereAtencion) {
      const confirmar = window.confirm(
        `La lectura ingresada (${lecturaNumero}) es menor que la base anterior (${base}). ¿Deseas guardarla de todos modos?`
      );
      if (!confirmar) return;
    }

    setGuardando(true);
    try {
      // Etiqueta impresa en la foto: servicio, medidor, fecha y hora de la toma.
      const etiqueta = `Servicio ${acometida.numero_servicio} · Medidor ${acometida.medidor_numero || 'S/N'} · ${new Date().toLocaleString('es-SV')}`;
      const [fotoLista1, fotoLista2] = await Promise.all([prepararFoto(foto1, etiqueta), prepararFoto(foto2, etiqueta)]);

      // Primero se guarda en el teléfono (nunca se pierde); el envío lo hace la cola.
      await encolarLectura({
        acometida,
        lecturaActual: lecturaNumero,
        estadoMedidor,
        requiereAtencion,
        observaciones,
        fotos: [fotoLista1, fotoLista2],
        gps: actualizarGps ? gps.coords : null
      });

      notificar.exito(navigator.onLine ? 'Lectura guardada. Enviando...' : 'Lectura guardada en el teléfono. Se enviará cuando haya señal.');
      await onGuardado();
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo guardar la lectura. Intenta de nuevo.'));
    } finally {
      setGuardando(false);
    }
  }

  return {
    lectura,
    setLectura,
    estadoMedidor,
    setEstadoMedidor,
    requiereAtencion,
    setRequiereAtencion,
    observaciones,
    setObservaciones,
    setFoto1,
    setFoto2,
    actualizarGps,
    cambiarActualizarGps,
    gps,
    base,
    consumo,
    menorQueBase,
    guardando,
    guardar
  };
}
