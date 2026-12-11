import { useContext } from 'react';
import { NotificacionesContext } from './notificacionesContext';

/** Devuelve { exito, error, info } para mostrar avisos sin bloquear la pantalla. */
export function useNotificar() {
  const contexto = useContext(NotificacionesContext);
  if (!contexto) throw new Error('useNotificar debe usarse dentro de <NotificacionesProvider>');
  return contexto;
}
