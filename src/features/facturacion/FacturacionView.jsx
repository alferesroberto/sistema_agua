import { useMemo, useState } from 'react';
import { useFacturacion } from './useFacturacion';
import ReciboImprimible from './ReciboImprimible';
import { dinero } from './formato';
import { filtrarAcometidas } from '../acometidas/padron';
import { PERIODO } from '../../shared/lib/config';
import { hoyElSalvador } from '../periodo/calculo';

const POR_LOTE = 50;

export default function FacturacionView({ zonas, acometidasActivas, fechaInicioPeriodo }) {
  const { filas, resumen, cargando, generando, generar } = useFacturacion(acometidasActivas);

  const [fechaHasta, setFechaHasta] = useState(() => fechaInicioPeriodo ?? hoyElSalvador());
  const [fechaCobro, setFechaCobro] = useState('');
  const [filtroZona, setFiltroZona] = useState('TODAS');
  const [busqueda, setBusqueda] = useState('');
  const [soloSaldo, setSoloSaldo] = useState(false);
  const [limite, setLimite] = useState(POR_LOTE);

  const visibles = useMemo(() => {
    const permitidas = new Set(filtrarAcometidas(acometidasActivas, filtroZona, busqueda).map((a) => a.id));
    return filas.filter((f) => permitidas.has(f.acometida_id) && (!soloSaldo || Number(f.saldo) > 0.001));
  }, [filas, acometidasActivas, filtroZona, busqueda, soloSaldo]);

  if (cargando) return <div className="pantalla-carga">Cargando facturas de {PERIODO.nombreMes.toLowerCase()}...</div>;

  function cambiar(setter, valor) {
    setter(valor);
    setLimite(POR_LOTE);
  }

  async function alGenerar(e) {
    e.preventDefault();
    await generar({ fechaHasta, fechaCobro });
  }

  return (
    <>
      <div className="facturas-pantalla">
        <div className="cabecera-vista">
          <h2 style={{ fontSize: '1.05rem' }}>Facturación — {PERIODO.etiqueta}</h2>
          <button type="button" className="btn btn-primario" disabled={visibles.length === 0} onClick={() => window.print()}>
            Imprimir recibos ({visibles.length})
          </button>
        </div>

        <form className="bloque" onSubmit={alGenerar}>
          <h3 style={{ marginBottom: 8, fontSize: '1rem' }}>Generar facturas del período</h3>
          <p className="ayuda-campo" style={{ marginBottom: 10 }}>
            Se crea una factura por cada acometida activa con lectura de {PERIODO.nombreMes.toLowerCase()}. La deuda y la multa se
            arrastran del mes anterior. Puedes volver a generar: solo se agregan las que falten.
          </p>
          <div className="fila-campos">
            <div>
              <label className="etiqueta" htmlFor="fac-hasta">El período de servicio termina el (día de la lectura)</label>
              <input id="fac-hasta" type="date" required value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} />
            </div>
            <div>
              <label className="etiqueta" htmlFor="fac-cobro">Fecha de pago (texto del recibo)</label>
              <input
                id="fac-cobro"
                type="text"
                maxLength={80}
                placeholder="Ej: 5 y 6 de enero de 2027"
                value={fechaCobro}
                onChange={(e) => setFechaCobro(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primario" disabled={generando}>
            {generando ? 'Generando...' : 'Generar facturas'}
          </button>
        </form>

        <div className="stat-grid cuatro">
          <div className="stat azul">
            <strong>{resumen.cantidad}</strong>
            <span>Facturas</span>
          </div>
          <div className="stat">
            <strong>{dinero(resumen.facturado)}</strong>
            <span>Total facturado</span>
          </div>
          <div className="stat verde">
            <strong>{dinero(resumen.pagado)}</strong>
            <span>Pagado</span>
          </div>
          <div className="stat naranja">
            <strong>{dinero(resumen.saldo)}</strong>
            <span>Pendiente de cobro</span>
          </div>
        </div>

        {resumen.porRevisar > 0 && (
          <p className="consumo-alerta" role="alert">
            {resumen.porRevisar} factura(s) tienen una lectura menor que la anterior (se cobró el mínimo). Revísalas en la ruta.
          </p>
        )}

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
            aria-label="Buscar factura"
            placeholder="Buscar por N°, nombre, medidor o caserío..."
            value={busqueda}
            onChange={(e) => cambiar(setBusqueda, e.target.value)}
          />
        </div>

        <label className="ayuda-campo" style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 10 }}>
          <input type="checkbox" checked={soloSaldo} onChange={(e) => cambiar(setSoloSaldo, e.target.checked)} />
          Solo con saldo pendiente
        </label>

        <div className="lista">
          {visibles.length === 0 ? (
            <p className="vacio">Aún no hay facturas con este filtro. Genera las del período arriba.</p>
          ) : (
            visibles.slice(0, limite).map((f) => (
              <div key={f.id} className={`tarjeta ${Number(f.saldo) > 0.001 ? 'pendiente' : 'leido'}`}>
                <div className="tarjeta-cuerpo">
                  <div className="tarjeta-titulo">
                    {f.numero_recibo} — {f.acometida.nombre_beneficiario}
                  </div>
                  <div className="tarjeta-meta">
                    {f.acometida.nombre_zona} • {f.acometida.nombre_caserio} • {f.consumo_m3} m³
                    {f.revisar ? ' • revisar lectura' : ''}
                  </div>
                </div>
                <div className="tarjeta-dato">
                  <small>Total</small>
                  <strong>{dinero(f.total_a_pagar)}</strong>
                  <small>Saldo {dinero(f.saldo)}</small>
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

      <ReciboImprimible facturas={visibles} />
    </>
  );
}
