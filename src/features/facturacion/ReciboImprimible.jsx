import { fechaCorta, valorRecibo } from './formato';
import QrRecibo from './QrRecibo';

const CONCEPTOS = [
  ['01', 'CARGO POR CONSUMO DE AGUA', 'cargo'],
  ['02', 'DEUDA PENDIENTE', 'deuda_anterior'],
  ['03', 'MULTA', 'multa'],
  ['04', 'OTROS', 'otros'],
  ['05', 'SUBSIDIOS O COMPENSACIONES', 'subsidio']
];

// La zona se imprime solo con su número o letra ("Zona 6A" -> "6A"), como en el recibo del Excel.
const zonaCorta = (nombre) => String(nombre ?? '').replace(/^zona\s*/i, '');

// Anchos de las columnas A..J de la hoja RECIBO del Excel.
const ANCHOS = [12.6, 8.1, 11, 10, 9.7, 4.3, 11.6, 12.7, 4, 12.6];

/**
 * Un recibo como tabla real de 10 columnas (A..J) con las mismas celdas combinadas de la hoja
 * RECIBO del Excel. Una tabla con bordes colapsados imprime las líneas continuas y alineadas.
 */
function CopiaRecibo({ factura, duplicado }) {
  const a = factura.acometida;
  const total = Number(factura.total_a_pagar ?? 0).toFixed(2);

  return (
    <table className="recibo">
      <colgroup>
        {ANCHOS.map((ancho, i) => (
          <col key={i} style={{ width: `${(ancho / 96.6) * 100}%` }} />
        ))}
      </colgroup>
      <tbody>
        <tr className="f1">
          <td className="duplicado">{duplicado ? 'DUPLICADO' : ''}</td>
          <td colSpan={8} className="titulo">ASOCIACIÓN COMUNAL EL BUEN PROGRESO</td>
          <td className="j etq-n">RECIBO No.</td>
        </tr>
        <tr className="f2">
          <td colSpan={2} rowSpan={6} className="logo">
            <img src="/logo-recibo.png" alt="" />
          </td>
          <td rowSpan={2} />
          <td colSpan={5} rowSpan={2} className="subtitulo">
            SISTEMA DE AGUA POTABLE <span className="hueco" /> CANTÓN CORRAL VIEJO, TENANCINGO, CUSCATLÁN, EL SALVADOR, C.A.
          </td>
          <td rowSpan={2} />
          <td rowSpan={2} className="j numero">{factura.numero_recibo}</td>
        </tr>
        <tr className="f3" />
        <tr className="f4">
          <td className="etq">NOMBRE:</td>
          <td colSpan={5} className="linea negrita cursiva">{a.nombre_beneficiario}</td>
          <td />
          <td className="j etq-j">MEDIDOR</td>
        </tr>
        <tr className="f5">
          <td colSpan={7} />
          <td className="j valor-j">{a.medidor_numero || 'S/N'}</td>
        </tr>
        <tr className="f6">
          <td className="etq">CASERÍO:</td>
          <td colSpan={5} className="linea">{a.nombre_caserio}</td>
          <td />
          <td className="j etq-j">ZONA</td>
        </tr>
        <tr className="f7">
          <td colSpan={7} />
          <td className="j valor-j">{zonaCorta(a.nombre_zona)}</td>
        </tr>

        <tr className="f8 caja negrita">
          <td colSpan={4}>LECTURAS</td>
          <td colSpan={2}>CONSUMO</td>
          <td colSpan={4}>PERÍODO DE SERVICIO</td>
        </tr>
        <tr className="f9 caja">
          <td colSpan={2}>ACTUAL</td>
          <td colSpan={2}>ANTERIOR</td>
          <td colSpan={2}>(m³)</td>
          <td>DESDE</td>
          <td>HASTA</td>
          <td colSpan={2}>CUBRE</td>
        </tr>
        <tr className="f10 caja">
          <td colSpan={2}>{factura.lectura_actual}</td>
          <td colSpan={2}>{factura.lectura_anterior}</td>
          <td colSpan={2}>{factura.consumo_m3}</td>
          <td>{fechaCorta(factura.fecha_desde)}</td>
          <td>{fechaCorta(factura.fecha_hasta)}</td>
          <td>{factura.dias}</td>
          <td>DÍAS</td>
        </tr>
        <tr className="f11">
          <td colSpan={10} />
        </tr>

        <tr className="f12 caja negrita">
          <td>CÓDIGO</td>
          <td colSpan={7}>CONCEPTO FACTURADO</td>
          <td colSpan={2}>VALOR (U.S. $)</td>
        </tr>
        {CONCEPTOS.map(([codigo, concepto, campo], i) => (
          <tr key={codigo} className="concepto">
            <td className="centro">{codigo}</td>
            <td colSpan={5} className="izq">
              {concepto}
              {codigo === '05' && <span className="menos">(MENOS)</span>}
            </td>
            {i === 0 && (
              <td colSpan={2} rowSpan={CONCEPTOS.length} className="celda-qr">
                <QrRecibo numeroRecibo={factura.numero_recibo} />
              </td>
            )}
            <td className="moneda">$</td>
            <td className="der">{valorRecibo(factura[campo])}</td>
          </tr>
        ))}

        <tr className="f18 caja">
          <td colSpan={2}>FECHA DE PAGO:</td>
          <td colSpan={4} className="cursiva">{factura.fecha_cobro}</td>
          <td colSpan={2}>TOTAL A PAGAR</td>
          <td className="moneda">$</td>
          <td className="der negrita">{total}</td>
        </tr>
        <tr className="nota">
          <td colSpan={10}>
            * Después de vencido pagará $ 1.15 de multa. <span className="hueco" /> * HORARIO DE PAGO: DE 8:00 a.m. a 12:00 m y de 1:00 a 4:00 p.m.
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** Hojas de recibos para imprimir (solo visibles al imprimir): cada hoja trae el recibo dos veces, igual que el Excel. */
export default function ReciboImprimible({ facturas, duplicado = false }) {
  return (
    <section className="recibos-impresion" aria-hidden="true">
      {facturas.map((f) => (
        <div key={f.id} className="recibo-hoja">
          <CopiaRecibo factura={f} duplicado={duplicado} />
          <div className="recibo-corte" />
          <CopiaRecibo factura={f} duplicado={duplicado} />
        </div>
      ))}
    </section>
  );
}
