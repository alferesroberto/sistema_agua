import { useState } from 'react';
import CapturaLectura from '../lecturas/CapturaLectura';
import OrdenRutaPanel from './OrdenRutaPanel';
import { PERIODO } from '../../shared/lib/config';

const POR_PAGINA = 15;

const MENSAJE_VACIO = {
  pendientes: 'No hay lecturas pendientes con este filtro.',
  leidos: 'Aún no se han registrado lecturas en esta sección.',
  inactivos: 'No hay acometidas inactivas con este filtro.'
};

export default function RutaLecturaView({ zonas, acometidas, filtros, listas, acciones, onLecturaGuardada, capturaAbierta = true }) {
  const [subTab, setSubTab] = useState('pendientes');
  const [pagina, setPagina] = useState(1);
  const [activaId, setActivaId] = useState(null);

  const { filtroZona, setFiltroZona, busqueda, setBusqueda } = filtros;
  const activa = acometidas.find((a) => a.id === activaId) ?? null;

  function cambiarSubTab(id) {
    setSubTab(id);
    setPagina(1);
  }

  async function toggleActivo(id, estadoActual) {
    const cambio = await acciones.toggleActivo(id, estadoActual);
    if (cambio && id === activaId) setActivaId(null);
  }

  async function alGuardar() {
    setActivaId(null);
    await onLecturaGuardada();
  }

  if (activa && capturaAbierta) {
    return (
      <CapturaLectura
        key={activa.id}
        acometida={activa}
        acometidas={acometidas}
        onVolver={() => setActivaId(null)}
        onGuardado={alGuardar}
        onToggleActivo={toggleActivo}
        onUbicarEnRuta={acciones.ubicarEnRuta}
      />
    );
  }

  const lista = subTab === 'pendientes' ? listas.pendientes : subTab === 'leidos' ? listas.leidas : listas.inactivas;
  const totalPaginas = Math.ceil(lista.length / POR_PAGINA);
  const paginaSegura = Math.min(pagina, Math.max(totalPaginas, 1));
  const visibles = lista.slice((paginaSegura - 1) * POR_PAGINA, paginaSegura * POR_PAGINA);

  return (
    <>
      <div className="filtros">
        <select
          aria-label="Filtrar por zona"
          value={filtroZona}
          onChange={(e) => {
            setFiltroZona(e.target.value);
            setPagina(1);
          }}
        >
          <option value="TODAS">Todas las Zonas ({acometidas.length})</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre_zona}
            </option>
          ))}
        </select>

        <input
          type="search"
          aria-label="Buscar acometida"
          placeholder="Buscar por N°, nombre, medidor o caserío..."
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setPagina(1);
          }}
        />
      </div>

      <div className="subtabs">
        <button
          type="button"
          className={`subtab${subTab === 'pendientes' ? ' is-pendiente' : ''}`}
          onClick={() => cambiarSubTab('pendientes')}
        >
          Pendientes ({listas.pendientes.length})
        </button>
        <button
          type="button"
          className={`subtab${subTab === 'leidos' ? ' is-leido' : ''}`}
          onClick={() => cambiarSubTab('leidos')}
        >
          Ya Leídos ({listas.leidas.length})
        </button>
        <button
          type="button"
          className={`subtab${subTab === 'inactivos' ? ' is-inactivo' : ''}`}
          onClick={() => cambiarSubTab('inactivos')}
        >
          Inactivos ({listas.inactivas.length})
        </button>
      </div>

      <div className="lista">
        {lista.length === 0 ? (
          <p className="vacio">{MENSAJE_VACIO[subTab]}</p>
        ) : (
          visibles.map((a) => {
            const esLeido = subTab === 'leidos';
            const esInactivo = subTab === 'inactivos';
            const abrible = !esLeido && !esInactivo && capturaAbierta;

            const contenido = (
              <>
                <div className="tarjeta-titulo">
                  <span className="ruta-seq">Ruta #{a.orden_ruta ?? '—'}</span>
                  No. {a.numero_servicio} — {a.nombre_beneficiario}
                </div>
                <div className="tarjeta-meta">
                  {a.nombre_zona} • {a.nombre_caserio} • Medidor: <b>{a.medidor_numero || 'S/N'}</b>
                </div>
              </>
            );

            return (
              <div key={a.id} className={`tarjeta ${esInactivo ? 'inactiva' : esLeido ? 'leido' : 'pendiente'}`}>
                <div className="tarjeta-cuerpo">
                  {abrible ? (
                    <button type="button" className="tarjeta-abrir" onClick={() => setActivaId(a.id)}>
                      {contenido}
                    </button>
                  ) : (
                    <div>{contenido}</div>
                  )}
                  <OrdenRutaPanel compacto acometida={a} acometidas={acometidas} onUbicar={acciones.ubicarEnRuta} />
                </div>

                <div className="tarjeta-dato">
                  {esLeido && (
                    <>
                      <small>Lectura {PERIODO.abrevMes}</small>
                      <strong>{a.lectura_periodo?.lectura_actual}</strong>
                    </>
                  )}
                  {abrible && (
                    <>
                      <small>Base {PERIODO.nombreMesAnterior.slice(0, 3)}</small>
                      <strong>{a.lectura_base}</strong>
                    </>
                  )}
                  <button
                    type="button"
                    className={`btn ${esInactivo ? 'btn-primario' : 'btn-peligro'}`}
                    style={{ marginTop: 6, fontSize: '0.75rem', minHeight: 32, padding: '4px 8px' }}
                    onClick={() => toggleActivo(a.id, a.activo !== false)}
                  >
                    {esInactivo ? 'Activar' : 'Desactivar'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {totalPaginas > 1 && (
        <div className="paginacion">
          <button
            type="button"
            className="btn"
            onClick={() => setPagina(Math.max(paginaSegura - 1, 1))}
            disabled={paginaSegura === 1}
          >
            &larr; Anterior
          </button>

          <span>
            Página <b>{paginaSegura}</b> de <b>{totalPaginas}</b>
          </span>

          <button
            type="button"
            className="btn"
            onClick={() => setPagina(Math.min(paginaSegura + 1, totalPaginas))}
            disabled={paginaSegura === totalPaginas}
          >
            Siguiente &rarr;
          </button>
        </div>
      )}
    </>
  );
}
