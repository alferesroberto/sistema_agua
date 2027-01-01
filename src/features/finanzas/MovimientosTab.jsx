import { useCallback, useEffect, useMemo, useState } from 'react';
import { cargarMovimientos, saldoCuenta, anularMovimiento, marcarBanco } from './api';
import MovimientoForm from './MovimientoForm';
import { dinero } from '../facturacion/formato';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';
import { hoyElSalvador } from '../periodo/calculo';
import { esBanco, fechaLegible, mesActual, rangoMes } from './util';

/** Libro de ingresos y egresos de una cuenta, mes por mes, con saldo corrido. */
export default function MovimientosTab({ cuentas, categorias }) {
  const notificar = useNotificar();
  const activas = cuentas.filter((c) => c.activa);
  const [cuentaId, setCuentaId] = useState(() => String(activas[0]?.id ?? cuentas[0]?.id ?? ''));
  const [mes, setMes] = useState(mesActual);
  const [datos, setDatos] = useState(null);
  const [formulario, setFormulario] = useState(null); // { modo, inicial }
  const [anulando, setAnulando] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [version, setVersion] = useState(0);

  const cuenta = cuentas.find((c) => String(c.id) === cuentaId);
  const catPorId = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);

  useEffect(() => {
    if (!cuentaId || !mes) return undefined;
    let vigente = true;
    const { desde, hasta } = rangoMes(mes);
    Promise.all([saldoCuenta(Number(cuentaId), desde), cargarMovimientos({ cuentaId: Number(cuentaId), desde, hasta })])
      .then(([saldoAnterior, filas]) => vigente && setDatos({ saldoAnterior, filas }))
      .catch((e) => {
        notificar.error(mensajeDeError(e, 'No se pudieron cargar los movimientos.'));
        if (vigente) setDatos({ saldoAnterior: 0, filas: [] });
      });
    return () => {
      vigente = false;
    };
  }, [cuentaId, mes, version, notificar]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  const lineas = useMemo(() => {
    if (!datos) return [];
    return datos.filas.reduce((acc, m) => {
      const anterior = acc.length ? acc[acc.length - 1].saldo : datos.saldoAnterior;
      const saldo = m.estado === 'vigente' ? anterior + (m.sentido === 'ingreso' ? Number(m.monto) : -Number(m.monto)) : anterior;
      acc.push({ m, saldo });
      return acc;
    }, []);
  }, [datos]);

  const totales = useMemo(() => {
    const vig = (datos?.filas ?? []).filter((m) => m.estado === 'vigente');
    const suma = (s) => vig.filter((m) => m.sentido === s).reduce((t, m) => t + Number(m.monto), 0);
    return { ingresos: suma('ingreso'), egresos: suma('egreso') };
  }, [datos]);

  async function confirmarAnular() {
    try {
      await anularMovimiento(anulando.id, motivo);
      notificar.exito(anulando.traslado_id ? 'Traslado anulado (las dos cuentas).' : 'Movimiento anulado.');
      setAnulando(null);
      setMotivo('');
      recargar();
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudo anular.'));
    }
  }

  async function alternarBanco(m) {
    try {
      await marcarBanco(m.id, m.fecha_banco ? null : hoyElSalvador() < m.fecha ? m.fecha : hoyElSalvador());
      recargar();
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudo actualizar.'));
    }
  }

  if (!cuenta) return <p className="vacio">Primero crea una cuenta en la pestaña Cuentas.</p>;

  return (
    <div className="fin-bloque">
      <div className="form-inline">
        <select aria-label="Cuenta" value={cuentaId} onChange={(e) => setCuentaId(e.target.value)}>
          {cuentas.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}{c.numero ? ` (${c.numero})` : ''}{c.activa ? '' : ' — inactiva'}</option>
          ))}
        </select>
        <input type="month" aria-label="Mes" value={mes} min="2026-01" onChange={(e) => e.target.value && setMes(e.target.value)} />
      </div>

      <div className="form-inline">
        <button type="button" className="btn btn-primario" onClick={() => setFormulario({ modo: 'ingreso' })}>+ Ingreso</button>
        <button type="button" className="btn" onClick={() => setFormulario({ modo: 'egreso' })}>+ Egreso</button>
        <button type="button" className="btn" onClick={() => setFormulario({ modo: 'traslado' })}>↔ Traslado</button>
      </div>

      {!datos ? (
        <p className="vacio">Cargando...</p>
      ) : (
        <div className="fin-tabla-caja">
          <table className="fin-tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Doc.</th>
                <th>Descripción</th>
                <th className="num">Ingreso</th>
                <th className="num">Egreso</th>
                <th className="num">Saldo</th>
                {esBanco(cuenta) && <th>Banco</th>}
                <th />
              </tr>
            </thead>
            <tbody>
              <tr className="fin-fila-saldo">
                <td colSpan={5}>Saldo anterior</td>
                <td className="num">{dinero(datos.saldoAnterior)}</td>
                {esBanco(cuenta) && <td />}
                <td />
              </tr>
              {lineas.map(({ m, saldo }) => {
                const cat = catPorId.get(m.categoria_id);
                const anulado = m.estado === 'anulado';
                return (
                  <tr key={m.id} className={anulado ? 'fin-anulado' : ''}>
                    <td>{fechaLegible(m.fecha)}</td>
                    <td>{m.documento ?? ''}</td>
                    <td>
                      {m.descripcion}
                      <small className="fin-cat">
                        {m.traslado_id ? 'Traslado' : cat?.nombre}
                        {anulado ? ` · ANULADO: ${m.motivo_anulacion}` : ''}
                      </small>
                    </td>
                    <td className="num">{m.sentido === 'ingreso' && !anulado ? dinero(m.monto) : ''}</td>
                    <td className="num">{m.sentido === 'egreso' && !anulado ? dinero(m.monto) : ''}</td>
                    <td className="num">{anulado ? '' : dinero(saldo)}</td>
                    {esBanco(cuenta) && (
                      <td>
                        {!anulado && (
                          <button
                            type="button"
                            className={`btn btn-chico${m.fecha_banco ? '' : ' btn-peligro'}`}
                            onClick={() => alternarBanco(m)}
                            title={m.fecha_banco ? 'Aplicado por el banco. Toca para dejarlo pendiente.' : 'Pendiente. Toca para marcarlo cobrado/aplicado.'}
                          >
                            {m.fecha_banco ? `✔ ${fechaLegible(m.fecha_banco)}` : 'Pendiente'}
                          </button>
                        )}
                      </td>
                    )}
                    <td className="fin-acciones">
                      {!anulado && !m.traslado_id && (
                        <button type="button" className="btn btn-chico" onClick={() => setFormulario({ modo: m.sentido, inicial: m })}>Editar</button>
                      )}
                      {!anulado && (
                        <button type="button" className="btn btn-chico btn-peligro" onClick={() => { setAnulando(m); setMotivo(''); }}>Anular</button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {lineas.length === 0 && (
                <tr><td colSpan={8} className="vacio">Sin movimientos en este mes.</td></tr>
              )}
              <tr className="fin-fila-saldo">
                <td colSpan={3}>Totales del mes</td>
                <td className="num">{dinero(totales.ingresos)}</td>
                <td className="num">{dinero(totales.egresos)}</td>
                <td className="num">{dinero(datos.saldoAnterior + totales.ingresos - totales.egresos)}</td>
                {esBanco(cuenta) && <td />}
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {formulario && (
        <MovimientoForm
          modo={formulario.modo}
          inicial={formulario.inicial}
          cuentas={cuentas}
          categorias={categorias}
          cuentaId={cuentaId}
          onCancelar={() => setFormulario(null)}
          onGuardado={() => { setFormulario(null); recargar(); }}
        />
      )}

      {anulando && (
        <div className="modal-fondo" role="dialog" aria-modal="true" aria-label="Anular movimiento">
          <div className="modal-caja">
            <h3 className="tarjeta-titulo">Anular movimiento</h3>
            <p>
              {anulando.descripcion} — {dinero(anulando.monto)}
              {anulando.traslado_id ? '. Es un traslado: se anulan las dos cuentas.' : '.'}
            </p>
            <input type="text" maxLength={300} aria-label="Motivo" placeholder="Motivo (ej. cheque anulado)" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            <div className="form-inline">
              <button type="button" className="btn btn-peligro" disabled={motivo.trim().length < 3} onClick={confirmarAnular}>Anular</button>
              <button type="button" className="btn" onClick={() => setAnulando(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
