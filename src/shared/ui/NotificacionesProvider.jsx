import { useCallback, useMemo, useState } from 'react';
import { NotificacionesContext } from './notificacionesContext';

const DURACION_MS = { exito: 3500, info: 3500, error: 7000 };
const MAX_VISIBLES = 4;

export default function NotificacionesProvider({ children }) {
  const [items, setItems] = useState([]);

  const quitar = useCallback((id) => {
    setItems((actuales) => actuales.filter((item) => item.id !== id));
  }, []);

  const agregar = useCallback(
    (tipo, texto) => {
      const id = crypto.randomUUID();
      setItems((actuales) => [...actuales.slice(-(MAX_VISIBLES - 1)), { id, tipo, texto }]);
      setTimeout(() => quitar(id), DURACION_MS[tipo]);
    },
    [quitar]
  );

  const api = useMemo(
    () => ({
      exito: (texto) => agregar('exito', texto),
      error: (texto) => agregar('error', texto),
      info: (texto) => agregar('info', texto)
    }),
    [agregar]
  );

  return (
    <NotificacionesContext.Provider value={api}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className={`toast toast-${item.tipo}`}>
            <span>{item.texto}</span>
            <button type="button" className="toast-cerrar" aria-label="Cerrar aviso" onClick={() => quitar(item.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </NotificacionesContext.Provider>
  );
}
