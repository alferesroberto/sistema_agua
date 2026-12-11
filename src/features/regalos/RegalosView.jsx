import { useMemo, useState } from 'react';
import { useRegalos } from './useRegalos';
import ListadoFirmas from './ListadoFirmas';
import { exportarRegalosCsv } from './exportRegalos';
import { filtrarAcometidas } from '../acometidas/padron';
import { CAMPANA_REGALO } from '../../shared/lib/config';
import { useNotificar } from '../../shared/ui/useNotificar';

const POR_LOTE = 50;

const SUBTABS = [
  { id: 'porEntregar', etiqueta: 'Por entregar', clase: 'is-pendiente' },
  { id: 'entregados', etiqueta: 'Entregados', clase: 'is-leido' },
  { id: 'sinCobro', etiqueta: 'Sin cobro', clase: 'is-inactivo' }
];

const VACIO = {
  porEntregar: 'No hay regalos pendientes de entrega con este filtro.',
  entregados: 'Aún no se ha entregado ningún regalo con este filtro.',
  sinCobro: 'Todos los beneficiarios de este filtro ya están cobrados.'
};

function formatearFecha(iso) {
  return iso ? new Date(iso).toLocaleDateString('es-SV', { day: '2-digit', month: 'short' }) : '';
}

export default function RegalosView({ zonas, acometidasActivas }) {
  const notificar = useNotificar();
  const { filas, resumen, cargando, ocupadoId, marcarCobro, marcarEntrega } = useRegalos(acometidasActivas);

  const [subTab, setSubTab] = useState('porEntregar');
  const [filtroZona, setFiltroZona] = useState('TODAS');
  const [busqueda, setBusqueda] = useState('');
  const [limite, setLimite] = useState(POR_LOTE);
  const [fechaListado] = useState(() => new Date());

  const listas = useMemo(() => {
    const filtradas = filtrarAcometidas(filas, filtroZona, busqueda);
    return {
      porEntregar: filtradas.filter((f) => f.cobrado && !f.entregado),
      entregados: filtradas.filter((f) => f.entregado),
      sinCobro: filtradas.filter((f) => !f.cobrado)
    };
  }, [filas, filtroZona, busqueda]);

  const lista = listas[subTab];

  function cambiar(setter, valor) {
    setter(valor);
    setLimite(POR_LOTE);
  }

  function confirmarEntrega(fila) {
    if (window.confirm(`¿Confirmas que se entregó el regalo a ${fila.nombre_beneficiario} (No. ${fila.numero_servicio})?`)) {
      marcarEntrega(fila);
    }
  }

  function exportar() {
    if (!exportarRegalosCsv(filas)) notificar.info('No hay beneficiarios para exportar.');
  }

  if (cargando) {
    return <div className="pantalla-carga">Cargando control de regalos...</div>;
  }

  const nombreZona = filtroZona === 'TODAS' ? 'Todas las zonas' : zonas.find((z) => String(z.id) === String(filtroZona))?.nombre_zona;
  const tituloListado = SUBTABS.find((t) => t.id === subTab).etiqueta;

  return (
    <>
    <div className="regalos-pantalla">
      <div className="cabecera-vista">
        <h2 style={{ fontSize: '1.05rem' }}>{CAMPANA_REGALO.etiqueta}</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-primario" disabled={lista.length === 0} onClick={() => window.print()}>
            Imprimir listado
          </button>
          <button type="button" className="btn" onClick={exportar}>
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="stat-grid cuatro">
        <div className="stat azul">
          <strong>{resumen.cobrados}</strong>
          <span>Cobrados (con derecho)</span>
        </div>
        <div className="stat verde">
          <strong>{resumen.entregados}</strong>
          <span>Regalos entregados</span>
        </div>
        <div className="stat naranja">
          <strong>{resumen.porEntregar}</strong>
          <span>Por entregar</span>
        </div>
        <div className="stat">
          <strong>{resumen.sinCobro}</strong>
          <span>Sin cobro (sin regalo)</span>
        </div>
      </div>

      <div className="filtros">
        <select
          aria-label="Filtrar por zona"
          value={filtroZona}
          onChange={(e) => cambiar(setFiltroZona, e.target.value)}
        >
          <option value="TODAS">Todas las Zonas ({resumen.total})</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre_zona}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Buscar beneficiario"
          placeholder="Buscar por N°, nombre, medidor o caserío..."
          value={busqueda}
          onChange={(e) => cambiar(setBusqueda, e.target.value)}
        />
      </div>

      <div className="subtabs">
        {SUBTABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`subtab${subTab === tab.id ? ` ${tab.clase}` : ''}`}
            onClick={() => cambiar(setSubTab, tab.id)}
          >
            {tab.etiqueta} ({listas[tab.id].length})
          </button>
        ))}
      </div>

      <div className="lista">
        {lista.length === 0 ? (
          <p className="vacio">{VACIO[subTab]}</p>
        ) : (
          lista.slice(0, limite).map((f) => {
            const ocupado = ocupadoId === f.id;
            return (
              <div
                key={f.id}
                className={`tarjeta ${subTab === 'entregados' ? 'leido' : subTab === 'porEntregar' ? 'pendiente' : 'inactiva'}`}
              >
                <div className="tarjeta-cuerpo">
                  <div className="tarjeta-titulo">
                    <span className="ruta-seq">No. {f.numero_servicio}</span>
                    {f.nombre_beneficiario}
                  </div>
                  <div className="tarjeta-meta">
                    {f.nombre_zona} • {f.nombre_caserio} • Medidor: <b>{f.medidor_numero || 'S/N'}</b>
                  </div>
                </div>

                <div className="tarjeta-acciones">
                  {subTab === 'sinCobro' && (
                    <button
                      type="button"
                      className="btn btn-primario btn-chico"
                      disabled={ocupado}
                      onClick={() => marcarCobro(f, true)}
                    >
                      Marcar cobrado
                    </button>
                  )}

                  {subTab === 'porEntregar' && (
                    <>
                      <small>Cobrado {formatearFecha(f.fecha_cobro)}</small>
                      <button
                        type="button"
                        className="btn btn-exito btn-chico"
                        style={{ minHeight: 36, fontSize: '0.8rem' }}
                        disabled={ocupado}
                        onClick={() => confirmarEntrega(f)}
                      >
                        Entregar regalo
                      </button>
                      <button
                        type="button"
                        className="btn btn-peligro btn-chico"
                        disabled={ocupado}
                        onClick={() => marcarCobro(f, false)}
                      >
                        Quitar cobro
                      </button>
                    </>
                  )}

                  {subTab === 'entregados' && (
                    <>
                      <small>Cobrado {formatearFecha(f.fecha_cobro)}</small>
                      <small>
                        <b>Entregado {formatearFecha(f.fecha_entrega)}</b>
                      </small>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {lista.length > limite && (
        <div className="mas-resultados">
          <button type="button" className="btn" onClick={() => setLimite((l) => l + POR_LOTE)}>
            Mostrar más ({lista.length - limite} restantes)
          </button>
        </div>
      )}
    </div>

    <ListadoFirmas filas={lista} titulo={tituloListado} subtitulo={nombreZona} fecha={fechaListado} />
    </>
  );
}
