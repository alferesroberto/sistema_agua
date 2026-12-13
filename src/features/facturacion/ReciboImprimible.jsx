import { dinero, fechaCorta } from './formato';

function CopiaRecibo({ factura, destino }) {
  const a = factura.acometida;
  const conceptos = [
    ['01', 'CARGO POR CONSUMO DE AGUA', factura.cargo],
    ['02', 'DEUDA PENDIENTE', factura.deuda_anterior],
    ['03', 'MULTA', factura.multa],
    ['04', 'OTROS', factura.otros],
    ['05', 'SUBSIDIOS O COMPENSACIONES', factura.subsidio]
  ];

  return (
    <div className="recibo">
      <div className="recibo-cabecera">
        <div>
          <strong>ASOCIACIÓN COMUNAL EL BUEN PROGRESO</strong>
          <div>SISTEMA DE AGUA POTABLE · CANTÓN CORRAL VIEJO, TENA</div>
        </div>
        <div className="recibo-numero">
          RECIBO No.
          <strong>{factura.numero_recibo}</strong>
          <small>{destino}</small>
        </div>
      </div>

      <div className="recibo-datos">
        <div>
          <b>NOMBRE:</b> {a.nombre_beneficiario}
        </div>
        <div>
          <b>CASERÍO:</b> {a.nombre_caserio} · <b>ZONA:</b> {a.nombre_zona}
        </div>
        <div>
          <b>MEDIDOR:</b> {a.medidor_numero || 'S/N'} · <b>SERVICIO:</b> {a.numero_servicio}
        </div>
      </div>

      <table className="recibo-lecturas">
        <thead>
          <tr>
            <th>Lectura actual</th>
            <th>Lectura anterior</th>
            <th>Consumo (m³)</th>
            <th>Desde</th>
            <th>Hasta</th>
            <th>Días</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{factura.lectura_actual}</td>
            <td>{factura.lectura_anterior}</td>
            <td>{factura.consumo_m3}</td>
            <td>{fechaCorta(factura.fecha_desde)}</td>
            <td>{fechaCorta(factura.fecha_hasta)}</td>
            <td>{factura.dias}</td>
          </tr>
        </tbody>
      </table>

      <table className="recibo-conceptos">
        <thead>
          <tr>
            <th>Código</th>
            <th>Concepto facturado</th>
            <th>Valor (US $)</th>
          </tr>
        </thead>
        <tbody>
          {conceptos.map(([codigo, concepto, valor]) => (
            <tr key={codigo}>
              <td>{codigo}</td>
              <td>{concepto}</td>
              <td>{dinero(valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="recibo-pie">
        <div>
          <b>FECHA DE PAGO:</b> {factura.fecha_cobro || '—'}
        </div>
        <div className="recibo-total">
          TOTAL A PAGAR <strong>{dinero(factura.total_a_pagar)}</strong>
        </div>
      </div>
      <p className="recibo-nota">* Después de vencido pagará {dinero(factura.multa || 1.15)} de multa.</p>
    </div>
  );
}

/** Hojas de recibos para imprimir (solo visibles al imprimir): cada hoja trae la copia del usuario y la de la asociación. */
export default function ReciboImprimible({ facturas }) {
  return (
    <section className="recibos-impresion" aria-hidden="true">
      {facturas.map((f) => (
        <div key={f.id} className="recibo-hoja">
          <CopiaRecibo factura={f} destino="Copia usuario" />
          <div className="recibo-corte" />
          <CopiaRecibo factura={f} destino="Copia asociación" />
        </div>
      ))}
    </section>
  );
}
