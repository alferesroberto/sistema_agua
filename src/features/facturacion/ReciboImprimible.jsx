import { fechaCorta, valorRecibo } from './formato';

const CONCEPTOS = [
  ['01', 'CARGO POR CONSUMO DE AGUA', 'cargo'],
  ['02', 'DEUDA PENDIENTE', 'deuda_anterior'],
  ['03', 'MULTA', 'multa'],
  ['04', 'OTROS', 'otros'],
  ['05', 'SUBSIDIOS O COMPENSACIONES', 'subsidio']
];

// La zona se imprime solo con su número o letra ("Zona 6A" -> "6A"), como en el recibo del Excel.
const zonaCorta = (nombre) => String(nombre ?? '').replace(/^zona\s*/i, '');

/** Un recibo, con la misma distribución de la hoja RECIBO del Excel (cuadrícula de 10 columnas). */
function CopiaRecibo({ factura }) {
  const a = factura.acometida;
  const total = Number(factura.total_a_pagar ?? 0).toFixed(2);

  return (
    <div className="recibo">
      <img className="r-logo" src="/logo-recibo.png" alt="" />

      <div className="r-titulo">ASOCIACIÓN COMUNAL EL BUEN PROGRESO</div>
      <div className="r-numero-etq">RECIBO No.</div>
      <div className="r-subtitulo">
        SISTEMA DE AGUA POTABLE <span className="r-espacio" /> CANTÓN CORRAL VIEJO, TENANCINGO, CUSCATLÁN, EL SALVADOR, C.A.
      </div>
      <div className="r-numero">{factura.numero_recibo}</div>

      <div className="r-etq-nombre">NOMBRE:</div>
      <div className="r-nombre">{a.nombre_beneficiario}</div>
      <div className="r-medidor-etq">MEDIDOR</div>
      <div className="r-medidor">{a.medidor_numero || 'S/N'}</div>

      <div className="r-etq-caserio">CASERÍO:</div>
      <div className="r-caserio">{a.nombre_caserio}</div>
      <div className="r-zona-etq">ZONA</div>
      <div className="r-zona">{zonaCorta(a.nombre_zona)}</div>

      <div className="r-cab r-lecturas-t">LECTURAS</div>
      <div className="r-cab r-consumo-t">CONSUMO</div>
      <div className="r-cab r-periodo-t">PERÍODO DE SERVICIO</div>

      <div className="r-cel r-actual-e">ACTUAL</div>
      <div className="r-cel r-anterior-e">ANTERIOR</div>
      <div className="r-cel r-m3-e">(m³)</div>
      <div className="r-cel r-desde-e">DESDE</div>
      <div className="r-cel r-hasta-e">HASTA</div>
      <div className="r-cel r-cubre-e">CUBRE</div>

      <div className="r-cel r-actual">{factura.lectura_actual}</div>
      <div className="r-cel r-anterior">{factura.lectura_anterior}</div>
      <div className="r-cel r-m3">{factura.consumo_m3}</div>
      <div className="r-cel r-desde">{fechaCorta(factura.fecha_desde)}</div>
      <div className="r-cel r-hasta">{fechaCorta(factura.fecha_hasta)}</div>
      <div className="r-cel r-cubre">{factura.dias}</div>
      <div className="r-cel r-dias">DÍAS</div>

      <div className="r-cab r-codigo-t">CÓDIGO</div>
      <div className="r-cab r-concepto-t">CONCEPTO FACTURADO</div>
      <div className="r-cab r-valor-t">VALOR (U.S. $)</div>

      {CONCEPTOS.map(([codigo, concepto, campo], i) => (
        <div key={codigo} className="r-fila-concepto" style={{ gridRow: 13 + i }}>
          <span className="r-codigo">{codigo}</span>
          <span className="r-concepto">
            {concepto}
            {codigo === '05' && <span className="r-menos">(MENOS)</span>}
          </span>
          <span className="r-moneda">$</span>
          <span className="r-valor">{valorRecibo(factura[campo])}</span>
        </div>
      ))}

      <div className="r-pago-etq" style={{ gridRow: 18 }}>FECHA DE PAGO:</div>
      <div className="r-pago" style={{ gridRow: 18 }}>{factura.fecha_cobro}</div>
      <div className="r-total-etq" style={{ gridRow: 18 }}>TOTAL A PAGAR</div>
      <div className="r-total" style={{ gridRow: 18 }}>
        <span>$</span>
        <b>{total}</b>
      </div>

      <div className="r-nota" style={{ gridRow: 19 }}>
        * Después de vencido pagará $ 1.15 de multa. <span className="r-espacio" /> * HORARIO DE PAGO: DE 8:00 a.m. a 12:00 m y de 1:00 a 4:00 p.m.
      </div>
    </div>
  );
}

/** Hojas de recibos para imprimir (solo visibles al imprimir): cada hoja trae el recibo dos veces, igual que el Excel. */
export default function ReciboImprimible({ facturas }) {
  return (
    <section className="recibos-impresion" aria-hidden="true">
      {facturas.map((f) => (
        <div key={f.id} className="recibo-hoja">
          <CopiaRecibo factura={f} />
          <div className="recibo-corte" />
          <CopiaRecibo factura={f} />
        </div>
      ))}
    </section>
  );
}
