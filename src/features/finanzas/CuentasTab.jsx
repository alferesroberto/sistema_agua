import { useState } from 'react';
import { guardarCuenta } from './api';
import { ETIQUETA_TIPO } from './util';
import { dinero } from '../facturacion/formato';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

const VACIA = { tipo: 'ahorro', nombre: '', numero: '', saldo_inicial: '0', fecha_saldo_inicial: '2026-01-01', activa: true };

/** Cuentas del libro: ahorros, corriente, caja chica y otras, con el saldo con que empezaron. */
export default function CuentasTab({ cuentas, onCambio }) {
  const notificar = useNotificar();
  const [edit, setEdit] = useState(null);

  async function guardar(e) {
    e.preventDefault();
    try {
      await guardarCuenta({ ...edit, saldo_inicial: Number(edit.saldo_inicial) });
      notificar.exito('Cuenta guardada.');
      setEdit(null);
      onCambio();
    } catch (err) {
      notificar.error(mensajeDeError(err, 'No se pudo guardar la cuenta.'));
    }
  }

  return (
    <div className="fin-bloque">
      <p className="ayuda-campo">
        El saldo inicial es el que tenía la cuenta en la fecha indicada; los movimientos empiezan desde esa fecha. Una cuenta abierta después
        (por ejemplo, una nueva de ahorro) se crea con su fecha de apertura y su saldo de apertura.
      </p>
      <div className="form-inline">
        <button type="button" className="btn btn-primario" onClick={() => setEdit({ ...VACIA, orden: cuentas.length + 1 })}>+ Nueva cuenta</button>
      </div>

      {cuentas.map((c) => (
        <article key={c.id} className={`tarjeta${c.activa ? '' : ' inactiva'}`}>
          <h3 className="tarjeta-titulo">{c.nombre}{c.numero ? ` · No. ${c.numero}` : ''}</h3>
          <p className="ayuda-campo">
            {ETIQUETA_TIPO[c.tipo]} · saldo inicial {dinero(c.saldo_inicial)} al {c.fecha_saldo_inicial}{c.activa ? '' : ' · inactiva'}
          </p>
          <button type="button" className="btn btn-chico" onClick={() => setEdit({ ...c, numero: c.numero ?? '', saldo_inicial: String(c.saldo_inicial) })}>Editar</button>
        </article>
      ))}

      {edit && (
        <div className="modal-fondo" role="dialog" aria-modal="true" aria-label="Cuenta">
          <form className="modal-caja fin-form" onSubmit={guardar}>
            <h3 className="tarjeta-titulo">{edit.id ? 'Editar cuenta' : 'Nueva cuenta'}</h3>
            <label className="etiqueta" htmlFor="cu-tipo">Tipo</label>
            <select id="cu-tipo" value={edit.tipo} onChange={(e) => setEdit({ ...edit, tipo: e.target.value })}>
              {Object.entries(ETIQUETA_TIPO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <label className="etiqueta" htmlFor="cu-nombre">Nombre</label>
            <input id="cu-nombre" type="text" required minLength={3} maxLength={80} value={edit.nombre} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} />
            <label className="etiqueta" htmlFor="cu-num">Número de cuenta (opcional)</label>
            <input id="cu-num" type="text" maxLength={30} value={edit.numero} onChange={(e) => setEdit({ ...edit, numero: e.target.value })} />
            <label className="etiqueta" htmlFor="cu-fecha">Fecha del saldo inicial</label>
            <input id="cu-fecha" type="date" required min="2026-01-01" value={edit.fecha_saldo_inicial} onChange={(e) => setEdit({ ...edit, fecha_saldo_inicial: e.target.value })} />
            <label className="etiqueta" htmlFor="cu-saldo">Saldo inicial ($)</label>
            <input id="cu-saldo" type="number" step="0.01" required value={edit.saldo_inicial} onChange={(e) => setEdit({ ...edit, saldo_inicial: e.target.value })} />
            <label className="etiqueta"><input type="checkbox" checked={edit.activa} onChange={(e) => setEdit({ ...edit, activa: e.target.checked })} /> Cuenta activa</label>
            <div className="form-inline">
              <button type="submit" className="btn btn-primario">Guardar</button>
              <button type="button" className="btn" onClick={() => setEdit(null)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
