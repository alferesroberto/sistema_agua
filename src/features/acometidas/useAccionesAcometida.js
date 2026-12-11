import { cambiarEstadoAcometida, reubicarEnRuta } from './api';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

/** Acciones sobre una acometida existente: activar/desactivar y reubicar en la ruta. */
export function useAccionesAcometida({ acometidas, recargar }) {
  const notificar = useNotificar();

  async function toggleActivo(acometidaId, estadoActual) {
    const nuevoEstado = !estadoActual;
    const mensaje = nuevoEstado
      ? '¿Reactivar esta acometida en la ruta de lecturas?'
      : '¿Desactivar esta acometida? Saldrá de la ruta hasta que la vuelvas a activar.';

    if (!window.confirm(mensaje)) return false;

    try {
      await cambiarEstadoAcometida(acometidaId, nuevoEstado);
      await recargar();
      return true;
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo actualizar el estado.'));
      return false;
    }
  }

  async function ubicarEnRuta(acometidaId, despuesDeId) {
    const actual = acometidas.find((a) => a.id === acometidaId);
    if (!actual?.zona_id) {
      notificar.error('Esta acometida no tiene zona asignada para reordenar la ruta.');
      return;
    }

    try {
      await reubicarEnRuta(acometidaId, despuesDeId);
      await recargar();
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo actualizar el orden de ruta.'));
    }
  }

  return { toggleActivo, ubicarEnRuta };
}
