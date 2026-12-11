import { ordenarPorRuta } from '../reportes/exportCsv';
import { CAMPANA_REGALO } from '../../shared/lib/config';

/**
 * Listado para imprimir (solo visible al imprimir): una fila por beneficiario
 * con un espacio amplio para que firme de recibido.
 */
export default function ListadoFirmas({ filas, titulo, subtitulo, fecha }) {
  const ordenadas = ordenarPorRuta(filas);
  const hoy = fecha.toLocaleDateString('es-SV', { day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <section className="impresion" aria-hidden="true">
      <h1>{CAMPANA_REGALO.etiqueta}</h1>
      <p className="impresion-sub">
        {titulo} · {subtitulo} · {hoy} · Total: {ordenadas.length}
      </p>

      <table>
        <thead>
          <tr>
            <th className="col-n">N°</th>
            <th className="col-serv">Servicio</th>
            <th>Beneficiario</th>
            <th>Caserío</th>
            <th className="col-med">Medidor</th>
            <th className="col-firma">Firma de recibido</th>
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((f, i) => (
            <tr key={f.id}>
              <td className="col-n">{i + 1}</td>
              <td className="col-serv">{f.numero_servicio}</td>
              <td>{f.nombre_beneficiario}</td>
              <td>{f.nombre_caserio}</td>
              <td className="col-med">{f.medidor_numero || 'S/N'}</td>
              <td className="col-firma" />
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
