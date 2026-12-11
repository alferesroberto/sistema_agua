import { useCallback, useState } from 'react';
import { useNotificar } from '../ui/useNotificar';

/**
 * Captura la ubicación del dispositivo.
 * coords: { lat, lng, precision } o null si todavía no hay lectura.
 */
export function useGps(inicial = null) {
  const notificar = useNotificar();
  const [coords, setCoords] = useState(inicial);
  const [obteniendo, setObteniendo] = useState(false);

  const capturar = useCallback(() => {
    if (!navigator.geolocation) {
      notificar.error('Tu dispositivo o navegador no soporta GPS.');
      return;
    }
    setObteniendo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          precision: Math.round(pos.coords.accuracy)
        });
        setObteniendo(false);
      },
      (err) => {
        console.warn('Error GPS:', err);
        notificar.error('No se pudo obtener el GPS. Asegúrate de tener activa la ubicación del teléfono.');
        setObteniendo(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [notificar]);

  return { coords, obteniendo, capturar };
}
