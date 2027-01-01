import { useCallback, useEffect, useState } from 'react';
import MovimientosTab from './MovimientosTab';
import ConciliacionTab from './ConciliacionTab';
import InformesTab from './InformesTab';
import DirectivasTab from './DirectivasTab';
import CuentasTab from './CuentasTab';
import { cargarCategorias, cargarCuentas } from './api';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

const TABS = [
  ['movimientos', 'Movimientos'],
  ['conciliacion', 'Conciliación'],
  ['informes', 'Informes'],
  ['directivas', 'Directivas'],
  ['cuentas', 'Cuentas']
];

/** Módulo de finanzas (tesorería): libro de cuentas, conciliación bancaria e informes para Hacienda. */
export default function FinanzasView() {
  const notificar = useNotificar();
  const [tab, setTab] = useState('movimientos');
  const [datos, setDatos] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const [cuentas, categorias] = await Promise.all([cargarCuentas(), cargarCategorias()]);
      setDatos({ cuentas, categorias });
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudo cargar finanzas.'));
      setDatos({ cuentas: [], categorias: [] });
    }
  }, [notificar]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!datos) return <div className="pantalla-carga">Cargando finanzas...</div>;

  return (
    <div className="finanzas">
      <div className="finanzas-pantalla">
        <div className="subtabs" role="tablist">
          {TABS.map(([id, texto]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`subtab${tab === id ? ' is-leido' : ''}`} onClick={() => setTab(id)}>
              {texto}
            </button>
          ))}
        </div>
      </div>

      {tab === 'movimientos' && <div className="finanzas-pantalla"><MovimientosTab cuentas={datos.cuentas} categorias={datos.categorias} /></div>}
      {tab === 'conciliacion' && <div className="finanzas-pantalla"><ConciliacionTab cuentas={datos.cuentas} /></div>}
      {tab === 'informes' && <InformesTab cuentas={datos.cuentas} />}
      {tab === 'directivas' && <div className="finanzas-pantalla"><DirectivasTab /></div>}
      {tab === 'cuentas' && <div className="finanzas-pantalla"><CuentasTab cuentas={datos.cuentas} onCambio={cargar} /></div>}
    </div>
  );
}
