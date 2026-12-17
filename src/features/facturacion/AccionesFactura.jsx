import { useState } from 'react';
import { dinero } from './formato';

/** Botones de una factura: cobrar, reimprimir y prórroga (omitir la multa del próximo mes). */
export default function AccionesFactura({ factura, onCobrar, onProrroga, onReimprimir, modoInicial = null }) {
  const saldo = Number(factura.saldo);
  const conSaldo = saldo > 0.001;
  const [modo, setModo] = useState(modoInicial); // 'cobro' | 'prorroga' | null
  const [monto, setMonto] = useState(saldo.toFixed(2));
  const [texto, setTexto] = useState('');
  const [guardando, setGuardando] = useState(false);

  function abrir(nuevo) {
    setMonto(saldo.toFixed(2));
    setTexto('');
    setModo(modo === nuevo ? null : nuevo);
  }

  async function confirmar(e) {
    e.preventDefault();
    if (guardando) return;
    setGuardando(true);
    const ok = modo === 'cobro' ? await onCobrar(factura, Number(monto), texto) : await onProrroga(factura, texto);
    setGuardando(false);
    if (ok) setModo(null);
  }

  const montoValido = Number(monto) > 0 && Number(monto) <= saldo + 0.001;

  return (
    <>
      <div className="acciones-factura">
        <button type="button" className="btn btn-chico btn-primario" disabled={!conSaldo} onClick={() => abrir('cobro')}>
          Cobrar
        </button>
        <button type="button" className="btn btn-chico" onClick={() => onReimprimir(factura)}>
          Reimprimir
        </button>
        <button type="button" className="btn btn-chico" disabled={!conSaldo} onClick={() => abrir('prorroga')}>
          No puede pagar (sin multa)
        </button>
      </div>

      {modo && (
        <form className="form-inline" onSubmit={confirmar}>
          {modo === 'cobro' && (
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max={saldo.toFixed(2)}
              aria-label="Monto cobrado"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
            />
          )}
          <input
            type="text"
            maxLength={300}
            aria-label={modo === 'cobro' ? 'Nota del cobro' : 'Motivo de la prórroga'}
            placeholder={modo === 'cobro' ? 'Nota (opcional)' : 'Motivo (opcional)'}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button type="submit" className="btn btn-chico btn-primario" disabled={guardando || (modo === 'cobro' && !montoValido)}>
            {guardando ? 'Guardando...' : modo === 'cobro' ? `Registrar cobro de ${dinero(monto)}` : 'Confirmar prórroga'}
          </button>
          {modo === 'prorroga' && (
            <small className="ayuda-campo" style={{ flexBasis: '100%' }}>
              La deuda se mantiene. Solo se omite la multa en la factura del próximo mes, y este mes sigue contando como mes sin pagar.
            </small>
          )}
        </form>
      )}
    </>
  );
}
