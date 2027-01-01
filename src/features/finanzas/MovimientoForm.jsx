import { useEffect, useMemo, useState } from 'react';
import { guardarMovimiento, registrarTraslado, cargarCobrosPeriodos } from './api';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';
import { hoyElSalvador } from '../periodo/calculo';
import { MESES } from './util';

/** Formulario de ingreso, egreso o traslado. `inicial` trae el movimiento cuando se edita. */
export default function MovimientoForm({ modo, cuentas, categorias, cuentaId, inicial, onGuardado, onCancelar }) {
  const notificar = useNotificar();
  const esTraslado = modo === 'traslado';
  const sentido = esTraslado ? null : modo; // 'ingreso' | 'egreso'
  const [fecha, setFecha] = useState(inicial?.fecha ?? hoyElSalvador());
  const [cuenta, setCuenta] = useState(String(inicial?.cuenta_id ?? cuentaId ?? cuentas[0]?.id ?? ''));
  const [destino, setDestino] = useState('');
  const [categoria, setCategoria] = useState(String(inicial?.categoria_id ?? ''));
  const [monto, setMonto] = useState(inicial ? String(inicial.monto) : '');
  const [documento, setDocumento] = useState(inicial?.documento ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [fechaBanco, setFechaBanco] = useState(inicial?.fecha_banco ?? '');
  const [cobro, setCobro] = useState(inicial?.cobro_mes ? `${inicial.cobro_anio}-${inicial.cobro_mes}` : '');
  const [cobros, setCobros] = useState([]);
  const [guardando, setGuardando] = useState(false);

  const lista = useMemo(() => categorias.filter((c) => c.tipo === sentido), [categorias, sentido]);
  const cat = categorias.find((c) => String(c.id) === categoria);
  const esRemesa = cat?.codigo === 'servicio_agua';
  const cuentaSel = cuentas.find((c) => String(c.id) === cuenta);

  useEffect(() => {
    if (!esRemesa) return undefined;
    let vigente = true;
    cargarCobrosPeriodos()
      .then((r) => vigente && setCobros(r))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [esRemesa]);

  function elegirCobro(valor) {
    setCobro(valor);
    const c = cobros.find((x) => `${x.anio}-${x.mes}` === valor);
    if (c && !monto && Number(c.pendiente) > 0) setMonto(String(c.pendiente));
    if (c && !descripcion) setDescripcion(`Remesa por cobros de ${MESES[c.mes - 1].toLowerCase()}/${c.anio}`);
  }

  const montoNum = Number(monto);
  const valido =
    Number.isFinite(montoNum) && montoNum > 0 && descripcion.trim().length >= 3 && fecha &&
    (esTraslado ? destino && destino !== cuenta : Boolean(categoria));

  async function guardar(e) {
    e.preventDefault();
    if (!valido || guardando) return;
    setGuardando(true);
    try {
      if (esTraslado) {
        await registrarTraslado({ origen: Number(cuenta), destino: Number(destino), fecha, monto: montoNum, descripcion: descripcion.trim(), documento });
      } else {
        const [anioC, mesC] = esRemesa && cobro ? cobro.split('-').map(Number) : [null, null];
        await guardarMovimiento({
          id: inicial?.id,
          cuentaId: Number(cuenta),
          fecha,
          sentido,
          categoriaId: Number(categoria),
          monto: montoNum,
          documento,
          descripcion: descripcion.trim(),
          fechaBanco,
          cobroMes: mesC,
          cobroAnio: anioC
        });
      }
      notificar.exito(esTraslado ? 'Traslado registrado.' : 'Movimiento guardado.');
      onGuardado();
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo guardar.'));
    } finally {
      setGuardando(false);
    }
  }

  const titulo = esTraslado ? 'Traslado entre cuentas' : `${inicial ? 'Editar' : 'Nuevo'} ${sentido}`;
  const cuentasActivas = cuentas.filter((c) => c.activa || String(c.id) === cuenta);

  return (
    <div className="modal-fondo" role="dialog" aria-modal="true" aria-label={titulo}>
      <form className="modal-caja fin-form" onSubmit={guardar}>
        <h3 className="tarjeta-titulo">{titulo}</h3>

        <label className="etiqueta" htmlFor="fm-fecha">Fecha</label>
        <input id="fm-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />

        <label className="etiqueta" htmlFor="fm-cuenta">{esTraslado ? 'Sale de' : 'Cuenta'}</label>
        <select id="fm-cuenta" value={cuenta} onChange={(e) => setCuenta(e.target.value)}>
          {cuentasActivas.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}{c.numero ? ` (${c.numero})` : ''}</option>
          ))}
        </select>

        {esTraslado ? (
          <>
            <label className="etiqueta" htmlFor="fm-destino">Entra a</label>
            <select id="fm-destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
              <option value="">Elige la cuenta...</option>
              {cuentasActivas.filter((c) => String(c.id) !== cuenta).map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}{c.numero ? ` (${c.numero})` : ''}</option>
              ))}
            </select>
          </>
        ) : (
          <>
            <label className="etiqueta" htmlFor="fm-cat">Categoría del informe</label>
            <select id="fm-cat" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="">Elige...</option>
              {lista.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </>
        )}

        {esRemesa && (
          <>
            <label className="etiqueta" htmlFor="fm-cobro">Cobros de qué período se están depositando</label>
            <select id="fm-cobro" value={cobro} onChange={(e) => elegirCobro(e.target.value)}>
              <option value="">Sin ligar a un período</option>
              {cobros.map((c) => (
                <option key={`${c.anio}-${c.mes}`} value={`${c.anio}-${c.mes}`}>
                  {MESES[c.mes - 1]} {c.anio} — cobrado ${Number(c.cobrado).toFixed(2)}, depositado ${Number(c.depositado).toFixed(2)}, falta ${Number(c.pendiente).toFixed(2)}
                </option>
              ))}
            </select>
          </>
        )}

        <label className="etiqueta" htmlFor="fm-monto">Monto ($)</label>
        <input id="fm-monto" type="number" inputMode="decimal" step="0.01" min="0.01" value={monto} onChange={(e) => setMonto(e.target.value)} required />

        <label className="etiqueta" htmlFor="fm-doc">N° de cheque o recibo (opcional)</label>
        <input id="fm-doc" type="text" maxLength={30} value={documento} onChange={(e) => setDocumento(e.target.value)} />

        <label className="etiqueta" htmlFor="fm-desc">Descripción</label>
        <input id="fm-desc" type="text" maxLength={200} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej. Pago de energía eléctrica" required />

        {!esTraslado && inicial && cuentaSel?.tipo !== 'caja_chica' && (
          <>
            <label className="etiqueta" htmlFor="fm-banco">Fecha en que el banco lo aplicó (vacío = pendiente)</label>
            <input id="fm-banco" type="date" value={fechaBanco} onChange={(e) => setFechaBanco(e.target.value)} />
          </>
        )}

        {!inicial && cuentaSel?.tipo === 'corriente' && sentido === 'egreso' && documento.trim() && (
          <p className="ayuda-campo">Queda como cheque pendiente de cobro hasta que lo marques cobrado.</p>
        )}

        <div className="form-inline">
          <button type="submit" className="btn btn-primario" disabled={!valido || guardando}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </button>
          <button type="button" className="btn" onClick={onCancelar} disabled={guardando}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
