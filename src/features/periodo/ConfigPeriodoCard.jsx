import { useEffect, useState } from 'react';
import { cargarConfigLecturas, guardarConfigLecturas } from './api';
import { useNotificar } from '../../shared/ui/useNotificar';
import { mensajeDeError } from '../../shared/lib/errores';

/** Regla de los períodos: día de inicio y días de lectura. El período de cada mes se crea solo. */
export default function ConfigPeriodoCard() {
  const notificar = useNotificar();
  const [diaInicio, setDiaInicio] = useState('19');
  const [dias, setDias] = useState('7');
  const [guardando, setGuardando] = useState(false);
  const [disponible, setDisponible] = useState(true);

  useEffect(() => {
    cargarConfigLecturas()
      .then((config) => {
        if (config) {
          setDiaInicio(String(config.dia_inicio));
          setDias(String(config.dias_lectura));
        }
      })
      .catch(() => setDisponible(false));
  }, []);

  if (!disponible) return null;

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    try {
      await guardarConfigLecturas({ diaInicio: Number(diaInicio), dias: Number(dias) });
      notificar.exito('Guardado. Recarga la página para aplicar el cambio.');
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo guardar la configuración.'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="bloque" onSubmit={guardar}>
      <h3 style={{ marginBottom: 8, fontSize: '1rem' }}>Período de lecturas</h3>
      <p style={{ marginBottom: 12, fontSize: '0.85rem', color: 'var(--texto-suave)' }}>
        Cada mes el período se abre solo en el día de inicio y permite capturar durante los días indicados. Si ampliaste los
        días, aplica también al período en curso.
      </p>
      <div className="fila-campos">
        <div>
          <label className="etiqueta" htmlFor="cfg-dia">Día de inicio (1 a 28)</label>
          <input id="cfg-dia" type="number" min="1" max="28" step="1" required value={diaInicio} onChange={(e) => setDiaInicio(e.target.value)} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="cfg-dias">Días para leer (1 a 31)</label>
          <input id="cfg-dias" type="number" min="1" max="31" step="1" required value={dias} onChange={(e) => setDias(e.target.value)} />
        </div>
      </div>
      <button type="submit" className="btn btn-primario" disabled={guardando}>
        {guardando ? 'Guardando...' : 'Guardar configuración'}
      </button>
    </form>
  );
}
