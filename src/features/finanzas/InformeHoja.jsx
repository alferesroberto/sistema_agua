import { valorRecibo } from '../facturacion/formato';
import { ETIQUETA_TIPO, fechaLegible, MESES, num } from './util';

const GRUPOS = { prestaciones: 'Prestaciones a trabajadores', insumos: 'Compra de insumos' };
const monto = (n) => valorRecibo(n);

function etiquetaCuenta(c) {
  return `${ETIQUETA_TIPO[c.tipo] ?? c.tipo}${c.numero ? ` No. ${c.numero}` : ''}${c.tipo === 'otra' ? ` — ${c.nombre}` : ''}`;
}

/** Filas de gastos: los grupos (prestaciones, insumos) llevan su total y el detalle por línea, como en el formato oficial. */
function filasEgresos(egresos) {
  const filas = [];
  const vistos = new Set();
  for (const e of egresos) {
    if (!e.grupo) {
      filas.push({ concepto: e.nombre, parcial: e.monto });
    } else if (!vistos.has(e.grupo)) {
      vistos.add(e.grupo);
      const miembros = egresos.filter((x) => x.grupo === e.grupo);
      filas.push({ concepto: GRUPOS[e.grupo], parcial: miembros.reduce((t, x) => t + num(x.monto), 0), grupo: true });
      for (const m of miembros) filas.push({ concepto: m.nombre, detalle: m.monto, sub: true });
    }
  }
  return filas;
}

/** Una hoja del informe financiero (mes o trimestre), lista para ver en pantalla e imprimir. */
export default function InformeHoja({ titulo, informe, firmantes, conciliaciones }) {
  const filas = filasEgresos(informe.egresos);
  return (
    <section className="fin-hoja">
      <h2 className="fin-asociacion">ASOCIACION COMUNAL EL BUEN PROGRESO</h2>
      <p className="fin-subasoc">Cantón Corral Viejo, Tenancingo</p>
      <div className="fin-titulo">
        <strong>INFORME FINANCIERO {titulo.tipo}</strong>
        <span>{titulo.etiqueta}</span>
      </div>

      <table className="fin-informe">
        <thead>
          <tr><th>Concepto</th><th className="num">Detalle</th><th className="num">Parcial</th><th className="num">Ingresos</th><th className="num">Gastos</th><th className="num">Saldo</th></tr>
        </thead>
        <tbody>
          <tr className="fin-sec"><td colSpan={5}>SALDO INICIAL</td><td className="num">{monto(informe.saldo_inicial)}</td></tr>
          {informe.cuentas.map((c) => (
            <tr key={`i${c.id}`}><td>{etiquetaCuenta(c)}</td><td /><td className="num">{monto(c.saldo_inicial)}</td><td /><td /><td /></tr>
          ))}

          <tr className="fin-sec"><td colSpan={3}>INGRESOS DEL MES</td><td className="num">{monto(informe.total_ingresos)}</td><td /><td /></tr>
          {informe.ingresos.map((i) => (
            <tr key={i.codigo}><td>{i.nombre}</td><td /><td className="num">{monto(i.monto)}</td><td /><td /><td /></tr>
          ))}

          <tr className="fin-sec"><td colSpan={4}>GASTOS DEL MES</td><td className="num">{monto(informe.total_egresos)}</td><td /></tr>
          {filas.map((f, i) => (
            <tr key={i} className={f.grupo ? 'fin-grupo' : ''}>
              <td className={f.sub ? 'fin-sub' : ''}>{f.concepto}</td>
              <td className="num">{f.sub ? monto(f.detalle) : ''}</td>
              <td className="num">{f.sub ? '' : monto(f.parcial)}</td>
              <td /><td /><td />
            </tr>
          ))}

          <tr className="fin-sec"><td colSpan={5}>SALDO FINAL</td><td className="num">{monto(informe.saldo_final)}</td></tr>
          {informe.cuentas.map((c) => (
            <tr key={`f${c.id}`}><td>{etiquetaCuenta(c)}</td><td /><td className="num">{monto(c.saldo_final)}</td><td /><td /><td /></tr>
          ))}
        </tbody>
      </table>

      {num(informe.traslados) > 0 && (
        <p className="fin-nota">Traslados entre cuentas en el período: ${num(informe.traslados).toFixed(2)} (no son ingreso ni gasto).</p>
      )}
      {!informe.cuadra && <p className="fin-alerta">Los saldos no cuadran con los movimientos. Revisa el libro antes de entregar.</p>}

      <div className="fin-firmas">
        {firmantes.length === 0 ? (
          <>
            <div><span className="fin-linea" />Tesorero</div>
            <div><span className="fin-linea" />Presidente</div>
          </>
        ) : (
          firmantes.map((f) => (
            <div className="fin-firmas-organo" key={f.organo}>
              <div><span className="fin-linea" />{f.tesorero || ' '}<small>Tesorero(a) {f.etiqueta}</small></div>
              <div><span className="fin-linea" />{f.presidente || ' '}<small>Presidente(a) {f.etiqueta}</small></div>
            </div>
          ))
        )}
      </div>

      <div className="fin-anexos">
        <strong>Anexos:</strong>
        <ul>
          <li>Copia de estado de cuenta de ahorros</li>
          <li>Copia de estado de cuenta corriente</li>
          <li>Copia de estado de cuenta de otras cuentas</li>
          <li>Conciliación de cuenta corriente</li>
        </ul>
      </div>

      {conciliaciones?.map((c) => (
        <div className="fin-concilia" key={c.cuenta_id}>
          <strong>Conciliación de {c.cuentaNombre} — {MESES[c.mes - 1]} {c.anio}</strong>
          <table className="fin-informe">
            <tbody>
              <tr><td>Saldo en libros al {fechaLegible(c.fecha_corte)}</td><td className="num">{num(c.saldo_libro).toFixed(2)}</td></tr>
              <tr><td>+ Cheques emitidos sin cobrar</td><td className="num">{num(c.cheques_en_transito).toFixed(2)}</td></tr>
              <tr><td>− Depósitos sin acreditar</td><td className="num">{num(c.depositos_en_transito).toFixed(2)}</td></tr>
              <tr><td>= Saldo esperado en el estado de cuenta</td><td className="num">{num(c.saldo_banco_esperado).toFixed(2)}</td></tr>
              <tr><td>Saldo según estado de cuenta del banco</td><td className="num">{c.saldo_banco == null ? 'sin registrar' : num(c.saldo_banco).toFixed(2)}</td></tr>
              {c.diferencia != null && <tr><td>Diferencia</td><td className="num">{num(c.diferencia).toFixed(2)}</td></tr>}
            </tbody>
          </table>
          {c.en_transito.length > 0 && (
            <>
              <small>Pendientes en el banco al cierre:</small>
              <ul className="fin-pend">
                {c.en_transito.map((t) => (
                  <li key={t.id}>{t.documento ? `Cheque ${t.documento}` : t.sentido === 'egreso' ? 'Retiro' : 'Depósito'} · {fechaLegible(t.fecha)} · {t.descripcion} · ${num(t.monto).toFixed(2)}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      ))}
    </section>
  );
}
