import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFacturacion } from './useFacturacion';
import ReciboImprimible from './ReciboImprimible';
import AccionesFactura from './AccionesFactura';
import MoraView from './MoraView';
import CierreCobro from './CierreCobro';
import EscanerCobro from './EscanerCobro';
import { useNotificar } from '../../shared/ui/useNotificar';
import { dinero } from './formato';
import { filtrarAcometidas } from '../acometidas/padron';
import { PERIODO } from '../../shared/lib/config';
import { hoyElSalvador } from '../periodo/calculo';

const POR_LOTE = 50;
const TAMANOS_TANDA = [10, 20, 25, 50, 100];

export default function FacturacionView({ zonas, acometidasActivas, fechaInicioPeriodo }) {
  const notificar = useNotificar();
  const { filas, resumen, cargando, generando, generar, cobrar, darProrroga } = useFacturacion(acometidasActivas);

  const [fechaHasta, setFechaHasta] = useState(() => fechaInicioPeriodo ?? hoyElSalvador());
  const [fechaCobro, setFechaCobro] = useState('');
  const [filtroZona, setFiltroZona] = useState('TODAS');
  const [busqueda, setBusqueda] = useState('');
  const [soloSaldo, setSoloSaldo] = useState(false);
  const [limite, setLimite] = useState(POR_LOTE);
  const [tamanoTanda, setTamanoTanda] = useState(25);
  const [tanda, setTanda] = useState(0);
  const [vista, setVista] = useState('recibos'); // 'recibos' | 'mora' | 'cierre'
  const [aReimprimir, setAReimprimir] = useState(null);
  const [escaneando, setEscaneando] = useState(false);
  const [escaneadaId, setEscaneadaId] = useState(null);

  // Reimprimir un solo recibo (duplicado): se dibuja solo ese recibo y se abre la impresión.
  useEffect(() => {
    if (!aReimprimir) return undefined;
    const limpiar = () => setAReimprimir(null);
    window.addEventListener('afterprint', limpiar, { once: true });
    window.print();
    return () => window.removeEventListener('afterprint', limpiar);
  }, [aReimprimir]);

  const visibles = useMemo(() => {
    const permitidas = new Set(filtrarAcometidas(acometidasActivas, filtroZona, busqueda).map((a) => a.id));
    const texto = busqueda.trim().toLowerCase();
    return filas.filter(
      (f) =>
        (permitidas.has(f.acometida_id) || (texto.length >= 4 && f.numero_recibo.toLowerCase().includes(texto))) &&
        (!soloSaldo || Number(f.saldo) > 0.001)
    );
  }, [filas, acometidasActivas, filtroZona, busqueda, soloSaldo]);

  // Recibo leído con la cámara (o escrito a mano): se abre su ficha lista para cobrar.
  const alLeerNumero = useCallback(
    (numero) => {
      const f = filas.find((x) => x.numero_recibo === numero);
      setEscaneando(false);
      if (!f) {
        notificar.error(`El recibo ${numero} no está en las facturas de este período.`);
        return;
      }
      setEscaneadaId(f.id);
    },
    [filas, notificar]
  );
  const escaneada = escaneadaId ? filas.find((f) => f.id === escaneadaId) : null;

  const totalTandas = Math.max(1, Math.ceil(visibles.length / tamanoTanda));
  const tandaActual = Math.min(tanda, totalTandas - 1);
  const enTanda = visibles.slice(tandaActual * tamanoTanda, (tandaActual + 1) * tamanoTanda);
  const rangoTanda = enTanda.length ? `${enTanda[0].numero_recibo} a ${enTanda[enTanda.length - 1].numero_recibo}` : '';

  if (cargando) return <div className="pantalla-carga">Cargando facturas de {PERIODO.nombreMes.toLowerCase()}...</div>;

  function cambiar(setter, valor) {
    setter(valor);
    setLimite(POR_LOTE);
    setTanda(0);
  }

  async function alGenerar(e) {
    e.preventDefault();
    await generar({ fechaHasta, fechaCobro });
  }

  const subtabs = (
    <div className="facturas-pantalla">
      <div className="subtabs" role="tablist">
        {[
          ['recibos', 'Recibos y cobro'],
          ['mora', 'Mora'],
          ['cierre', 'Cierre de cobro']
        ].map(([id, texto]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={vista === id}
            className={`subtab${vista === id ? ' is-leido' : ''}`}
            onClick={() => setVista(id)}
          >
            {texto}
          </button>
        ))}
      </div>
    </div>
  );

  if (vista === 'mora') {
    return (
      <>
        {subtabs}
        <div className="facturas-pantalla">
          <MoraView zonas={zonas} acometidasActivas={acometidasActivas} />
        </div>
      </>
    );
  }

  if (vista === 'cierre') {
    return (
      <>
        {subtabs}
        <CierreCobro filas={filas} />
      </>
    );
  }

  return (
    <>
      {subtabs}
      {escaneando && <EscanerCobro onNumero={alLeerNumero} onCerrar={() => setEscaneando(false)} />}
      {escaneada && (
        <div className="modal-fondo facturas-pantalla" role="dialog" aria-modal="true" aria-label="Cobrar recibo">
          <div className="modal-caja ficha-cobro">
            <div className="tarjeta-titulo">
              {escaneada.numero_recibo} — {escaneada.acometida.nombre_beneficiario}
            </div>
            <div className="tarjeta-meta">
              {escaneada.acometida.nombre_zona} • {escaneada.acometida.nombre_caserio} • {escaneada.consumo_m3} m³
            </div>
            <div className="stat-grid">
              <div className="stat">
                <strong>{dinero(escaneada.total_a_pagar)}</strong>
                <span>Total</span>
              </div>
              <div className={`stat ${Number(escaneada.saldo) > 0.001 ? 'naranja' : 'verde'}`}>
                <strong>{dinero(escaneada.saldo)}</strong>
                <span>{Number(escaneada.saldo) > 0.001 ? 'Por cobrar' : 'Pagado'}</span>
              </div>
            </div>
            <AccionesFactura
              key={`${escaneada.id}-${Number(escaneada.saldo)}`}
              factura={escaneada}
              modoInicial={Number(escaneada.saldo) > 0.001 ? 'cobro' : null}
              onCobrar={cobrar}
              onProrroga={darProrroga}
              onReimprimir={setAReimprimir}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primario" onClick={() => { setEscaneadaId(null); setEscaneando(true); }}>
                Escanear siguiente
              </button>
              <button type="button" className="btn" onClick={() => setEscaneadaId(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="facturas-pantalla">
        <div className="cabecera-vista">
          <h2 style={{ fontSize: '1.05rem' }}>Facturación — {PERIODO.etiqueta}</h2>
          <button type="button" className="btn btn-primario" disabled={filas.length === 0} onClick={() => setEscaneando(true)}>
            Escanear recibo
          </button>
        </div>

        <div className="bloque">
          <h3 style={{ marginBottom: 8, fontSize: '1rem' }}>Imprimir recibos por tandas</h3>
          <p className="ayuda-campo" style={{ marginBottom: 10 }}>
            Se imprime solo una tanda a la vez para no saturar la impresora. Elige la zona en los filtros de abajo y el tamaño de la tanda.
            Cada recibo ocupa una hoja carta (dos copias).
          </p>
          <div className="fila-campos">
            <div>
              <label className="etiqueta" htmlFor="fac-tamano">Recibos por tanda</label>
              <select id="fac-tamano" value={tamanoTanda} onChange={(e) => { setTamanoTanda(Number(e.target.value)); setTanda(0); }}>
                {TAMANOS_TANDA.map((n) => (
                  <option key={n} value={n}>{n} recibos</option>
                ))}
              </select>
            </div>
            <div>
              <label className="etiqueta" htmlFor="fac-tanda">Tanda a imprimir</label>
              <select id="fac-tanda" value={tandaActual} onChange={(e) => setTanda(Number(e.target.value))}>
                {Array.from({ length: totalTandas }, (_, i) => {
                  const ini = visibles[i * tamanoTanda]?.numero_recibo;
                  const fin = visibles[Math.min((i + 1) * tamanoTanda, visibles.length) - 1]?.numero_recibo;
                  return (
                    <option key={i} value={i}>
                      Tanda {i + 1} de {totalTandas}{ini ? ` (${ini} a ${fin})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primario" disabled={enTanda.length === 0} onClick={() => { setAReimprimir(null); window.print(); }}>
              Imprimir tanda {tandaActual + 1} ({enTanda.length} recibos{rangoTanda ? `: ${rangoTanda}` : ''})
            </button>
            <button type="button" className="btn" disabled={tandaActual >= totalTandas - 1} onClick={() => setTanda(tandaActual + 1)}>
              Siguiente tanda →
            </button>
          </div>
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
              <div key={f.id} className={`tarjeta tarjeta-col ${Number(f.saldo) > 0.001 ? 'pendiente' : 'leido'}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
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
                <AccionesFactura factura={f} onCobrar={cobrar} onProrroga={darProrroga} onReimprimir={setAReimprimir} />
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

      <ReciboImprimible facturas={aReimprimir ? [aReimprimir] : enTanda} duplicado={Boolean(aReimprimir)} />
    </>
  );
}
