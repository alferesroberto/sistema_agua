import { useMemo, useState } from 'react';
import { useMora } from './useMora';
import { dinero } from './formato';
import { filtrarAcometidas } from '../acometidas/padron';

const POR_LOTE = 50;

/** Quiénes pagaron, quiénes no y cuántos meses llevan sin pagar. */
export default function MoraView({ zonas, acometidasActivas }) {
  const { filas, mesesCorte, cargando } = useMora(acometidasActivas);
  const [estado, setEstado] = useState('deuda'); // 'deuda' | 'pagaron' | 'todos'
  const [minMeses, setMinMeses] = useState(0);
  const [filtroZona, setFiltroZona] = useState('TODAS');
  const [busqueda, setBusqueda] = useState('');
  const [limite, setLimite] = useState(POR_LOTE);

  const resumen = useMemo(() => {
    const debe = filas.filter((m) => m.saldo_actual > 0.001);
    const cuenta = (min, max) => debe.filter((m) => m.meses_mora >= min && m.meses_mora <= max).length;
    return {
      pagaron: filas.length - debe.length,
      debenTotal: debe.length,
      m1: cuenta(1, 1),
      m2: cuenta(2, 2),
      m3: cuenta(3, mesesCorte - 1),
      corte: cuenta(mesesCorte, Infinity),
      deuda: debe.reduce((t, m) => t + m.saldo_actual, 0)
    };
  }, [filas, mesesCorte]);

  const visibles = useMemo(() => {
    const permitidas = new Set(filtrarAcometidas(acometidasActivas, filtroZona, busqueda).map((a) => a.id));
    return filas.filter((m) => {
      if (!permitidas.has(m.acometida_id)) return false;
      const debe = m.saldo_actual > 0.001;
      if (estado === 'deuda' && !debe) return false;
      if (estado === 'pagaron' && debe) return false;
      return m.meses_mora >= minMeses;
    });
  }, [filas, acometidasActivas, filtroZona, busqueda, estado, minMeses]);

  if (cargando) return <div className="pantalla-carga">Cargando mora...</div>;

  function cambiar(setter, valor) {
    setter(valor);
    setLimite(POR_LOTE);
  }

  return (
    <div>
      <div className="stat-grid cuatro">
        <div className="stat verde">
          <strong>{resumen.pagaron}</strong>
          <span>Al día</span>
        </div>
        <div className="stat naranja">
          <strong>{resumen.debenTotal}</strong>
          <span>Con saldo ({dinero(resumen.deuda)})</span>
        </div>
        <div className="stat">
          <strong>{resumen.m1} / {resumen.m2} / {resumen.m3}</strong>
          <span>1 / 2 / 3 meses sin pagar</span>
        </div>
        <div className="stat azul">
          <strong>{resumen.corte}</strong>
          <span>{mesesCorte}+ meses (suspensión)</span>
        </div>
      </div>

      <div className="filtros">
        <select aria-label="Estado de pago" value={estado} onChange={(e) => cambiar(setEstado, e.target.value)}>
          <option value="deuda">Con saldo pendiente</option>
          <option value="pagaron">Pagaron (al día)</option>
          <option value="todos">Todos</option>
        </select>
        <select aria-label="Meses sin pagar" value={minMeses} onChange={(e) => cambiar(setMinMeses, Number(e.target.value))}>
          <option value={0}>Cualquier cantidad de meses</option>
          <option value={1}>1 mes o más</option>
          <option value={2}>2 meses o más</option>
          <option value={3}>3 meses o más</option>
          <option value={mesesCorte}>{mesesCorte} meses o más (corte)</option>
        </select>
      </div>
      <div className="filtros">
        <select aria-label="Filtrar por zona" value={filtroZona} onChange={(e) => cambiar(setFiltroZona, e.target.value)}>
          <option value="TODAS">Todas las zonas</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre_zona}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Buscar"
          placeholder="Buscar por nombre, medidor o caserío..."
          value={busqueda}
          onChange={(e) => cambiar(setBusqueda, e.target.value)}
        />
      </div>

      <p className="ayuda-campo" style={{ marginBottom: 8 }}>
        {visibles.length} persona(s). Los meses cuentan hacia atrás desde la factura más reciente; el mes en curso cuenta mientras no pague.
      </p>

      <div className="lista">
        {visibles.length === 0 ? (
          <p className="vacio">No hay resultados con este filtro.</p>
        ) : (
          visibles.slice(0, limite).map((m) => (
            <div key={m.acometida_id} className={`tarjeta ${m.meses_mora >= mesesCorte ? 'mora-alta' : m.saldo_actual > 0.001 ? 'pendiente' : 'leido'}`}>
              <div className="tarjeta-cuerpo">
                <div className="tarjeta-titulo">{m.acometida.nombre_beneficiario}</div>
                <div className="tarjeta-meta">
                  {m.acometida.nombre_zona} • {m.acometida.nombre_caserio} • {m.ultimo_recibo}
                  {m.con_prorroga ? ' • con prórroga' : ''}
                </div>
              </div>
              <div className="tarjeta-dato">
                <small>{m.meses_mora} {m.meses_mora === 1 ? 'mes' : 'meses'}</small>
                <strong>{dinero(m.saldo_actual)}</strong>
                {m.meses_mora >= mesesCorte && <small>Corte</small>}
              </div>
            </div>
          ))
        )}
      </div>

      {visibles.length > limite && (
        <div className="mas-resultados">
          <button type="button" className="btn" onClick={() => setLimite(limite + POR_LOTE)}>
            Mostrar más ({visibles.length - limite} restantes)
          </button>
        </div>
      )}
    </div>
  );
}
