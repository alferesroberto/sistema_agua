import { useEffect, useState } from 'react';
import { cargarConciliacion, guardarConciliacion, marcarBanco } from './api';
import { dinero } from '../facturacion/formato';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';
import { hoyElSalvador } from '../periodo/calculo';
import { fechaLegible, mesActual, rangoMes } from './util';

/** Conciliación mensual: saldo del libro contra el estado de cuenta, con cheques y depósitos en tránsito. */
export default function ConciliacionTab({ cuentas }) {
  const notificar = useNotificar();
  const bancarias = cuentas.filter((c) => c.tipo !== 'caja_chica' && c.activa);
  const [cuentaId, setCuentaId] = useState(() => String((bancarias.find((c) => c.tipo === 'corriente') ?? bancarias[0])?.id ?? ''));
  const [mes, setMes] = useState(mesActual);
  const [r, setR] = useState(null);
  const [saldoBanco, setSaldoBanco] = useState('');
  const [notas, setNotas] = useState('');
  const [version, setVersion] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [fechasCobro, setFechasCobro] = useState({});

  useEffect(() => {
    if (!cuentaId) return undefined;
    let vigente = true;
    const { anio, mes: m } = rangoMes(mes);
    cargarConciliacion(Number(cuentaId), anio, m)
      .then((x) => {
        if (!vigente) return;
        setR(x);
        setSaldoBanco(x.saldo_banco == null ? '' : String(x.saldo_banco));
        setNotas(x.notas ?? '');
      })
      .catch((e) => {
        notificar.error(mensajeDeError(e, 'No se pudo cargar la conciliación.'));
        if (vigente) setR(null);
      });
    return () => {
      vigente = false;
    };
  }, [cuentaId, mes, version, notificar]);

  async function guardar() {
    const { anio, mes: m } = rangoMes(mes);
    setGuardando(true);
    try {
      await guardarConciliacion({ cuentaId: Number(cuentaId), anio, mes: m, saldoBanco: Number(saldoBanco), notas });
      notificar.exito('Conciliación guardada.');
      setVersion((v) => v + 1);
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudo guardar.'));
    } finally {
      setGuardando(false);
    }
  }

  async function cobrar(item) {
    const fecha = fechasCobro[item.id] || hoyElSalvador();
    try {
      await marcarBanco(item.id, fecha < item.fecha ? item.fecha : fecha);
      setVersion((v) => v + 1);
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudo marcar.'));
    }
  }

  if (bancarias.length === 0) return <p className="vacio">No hay cuentas bancarias activas.</p>;
  const cuadra = r && r.diferencia != null && Math.abs(Number(r.diferencia)) < 0.005;

  return (
    <div className="fin-bloque">
      <div className="form-inline">
        <select aria-label="Cuenta" value={cuentaId} onChange={(e) => setCuentaId(e.target.value)}>
          {bancarias.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}{c.numero ? ` (${c.numero})` : ''}</option>
          ))}
        </select>
        <input type="month" aria-label="Mes" value={mes} min="2026-01" onChange={(e) => e.target.value && setMes(e.target.value)} />
      </div>

      {!r ? (
        <p className="vacio">Cargando...</p>
      ) : (
        <>
          <div className="fin-resumen">
            <div><small>Saldo en libros al {fechaLegible(r.fecha_corte)}</small><strong>{dinero(r.saldo_libro)}</strong></div>
            <div><small>+ Cheques sin cobrar</small><strong>{dinero(r.cheques_en_transito)}</strong></div>
            <div><small>− Depósitos sin acreditar</small><strong>{dinero(r.depositos_en_transito)}</strong></div>
            <div><small>= Saldo que debe mostrar el banco</small><strong>{dinero(r.saldo_banco_esperado)}</strong></div>
          </div>

          <div className="fin-bloque-form">
            <label className="etiqueta" htmlFor="conc-banco">Saldo del estado de cuenta del banco al cierre del mes ($)</label>
            <input id="conc-banco" type="number" inputMode="decimal" step="0.01" value={saldoBanco} onChange={(e) => setSaldoBanco(e.target.value)} />
            <input type="text" maxLength={500} aria-label="Notas" placeholder="Notas (opcional)" value={notas} onChange={(e) => setNotas(e.target.value)} />
            <button type="button" className="btn btn-primario" disabled={saldoBanco === '' || guardando} onClick={guardar}>
              {guardando ? 'Guardando...' : 'Guardar conciliación'}
            </button>
            {r.diferencia != null && (
              <p className={cuadra ? 'fin-ok' : 'fin-alerta'} role="status">
                {cuadra ? '✔ Cuadra con el banco.' : `Diferencia de ${dinero(r.diferencia)} contra lo esperado. Revisa cheques o depósitos que falten por registrar o marcar.`}
              </p>
            )}
          </div>

          <h3 className="fin-subtitulo">Pendientes en el banco ({r.en_transito.length})</h3>
          {r.en_transito.length === 0 ? (
            <p className="vacio">No hay cheques ni depósitos pendientes.</p>
          ) : (
            <div className="fin-tabla-caja">
              <table className="fin-tabla">
                <thead><tr><th>Fecha</th><th>Doc.</th><th>Descripción</th><th>Tipo</th><th className="num">Monto</th><th /></tr></thead>
                <tbody>
                  {r.en_transito.map((t) => (
                    <tr key={t.id}>
                      <td>{fechaLegible(t.fecha)}</td>
                      <td>{t.documento ?? ''}</td>
                      <td>{t.descripcion}</td>
                      <td>{t.sentido === 'egreso' ? 'Cheque/retiro' : 'Depósito'}</td>
                      <td className="num">{dinero(t.monto)}</td>
                      <td className="fin-acciones">
                        <input type="date" aria-label="Fecha en que el banco lo aplicó" value={fechasCobro[t.id] ?? hoyElSalvador()} onChange={(e) => setFechasCobro((f) => ({ ...f, [t.id]: e.target.value }))} />
                        <button type="button" className="btn btn-chico" onClick={() => cobrar(t)}>Ya se cobró</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3 className="fin-subtitulo">Cheques cobrados en el mes ({r.cobrados_en_mes.length})</h3>
          {r.cobrados_en_mes.length === 0 ? (
            <p className="vacio">Ninguno marcado como cobrado en este mes.</p>
          ) : (
            <div className="fin-tabla-caja">
              <table className="fin-tabla">
                <thead><tr><th>Cheque</th><th>Emitido</th><th>Cobrado</th><th>Descripción</th><th className="num">Monto</th></tr></thead>
                <tbody>
                  {r.cobrados_en_mes.map((t) => (
                    <tr key={t.id}>
                      <td>{t.documento}</td>
                      <td>{fechaLegible(t.fecha)}</td>
                      <td>{fechaLegible(t.fecha_banco)}</td>
                      <td>{t.descripcion}</td>
                      <td className="num">{dinero(t.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
