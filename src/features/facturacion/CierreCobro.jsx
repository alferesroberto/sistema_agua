import { useEffect, useMemo, useState } from 'react';
import { cargarPagos } from './api';
import { dinero } from './formato';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';
import { PERIODO } from '../../shared/lib/config';

const diaSV = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/El_Salvador' });
const diaLegible = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('es-SV', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
const suma = (lista, f) => lista.reduce((t, x) => t + Number(f(x) ?? 0), 0);

/** Reporte de cierre del cobro del período: lo recolectado por día y por zona. */
export default function CierreCobro({ filas }) {
  const notificar = useNotificar();
  const [pagos, setPagos] = useState(null);
  const [hoy] = useState(() => new Date().toLocaleDateString('es-SV', { timeZone: 'America/El_Salvador' }));

  useEffect(() => {
    let vigente = true;
    cargarPagos(PERIODO)
      .then((r) => vigente && setPagos(r))
      .catch((e) => {
        notificar.error(mensajeDeError(e, 'No se pudieron cargar los pagos.'));
        if (vigente) setPagos([]);
      });
    return () => {
      vigente = false;
    };
  }, [notificar]);

  const r = useMemo(() => {
    if (!pagos) return null;
    const porZona = new Map();
    for (const f of filas) {
      const z = f.acometida.nombre_zona;
      const fila = porZona.get(z) ?? { zona: z, recibos: 0, pagaron: 0, facturado: 0, cobrado: 0 };
      fila.recibos += 1;
      fila.facturado += Number(f.total_a_pagar);
      fila.cobrado += Number(f.pagado);
      if (Number(f.total_a_pagar) > 0 && Number(f.saldo) <= 0.001) fila.pagaron += 1;
      porZona.set(z, fila);
    }
    const porDia = new Map();
    for (const p of pagos) {
      const d = diaSV(p.fecha);
      const fila = porDia.get(d) ?? { dia: d, pagos: 0, monto: 0 };
      fila.pagos += 1;
      fila.monto += Number(p.monto);
      porDia.set(d, fila);
    }
    const conPago = filas.filter((f) => Number(f.pagado) > 0);
    return {
      zonas: [...porZona.values()].sort((a, b) => a.zona.localeCompare(b.zona, 'es', { numeric: true })),
      dias: [...porDia.values()].sort((a, b) => a.dia.localeCompare(b.dia)),
      cobrado: suma(pagos, (p) => p.monto),
      facturado: suma(filas, (f) => f.total_a_pagar),
      pendiente: suma(filas, (f) => f.saldo),
      cargo: suma(filas, (f) => f.cargo),
      deuda: suma(filas, (f) => f.deuda_anterior),
      multa: suma(filas, (f) => f.multa),
      otros: suma(filas, (f) => f.otros),
      subsidio: suma(filas, (f) => f.subsidio),
      completos: filas.filter((f) => Number(f.total_a_pagar) > 0 && Number(f.saldo) <= 0.001).length,
      parciales: conPago.filter((f) => Number(f.saldo) > 0.001).length,
      sinPago: filas.filter((f) => Number(f.pagado) === 0 && Number(f.total_a_pagar) > 0).length
    };
  }, [pagos, filas]);

  if (!r) return <div className="pantalla-carga">Calculando cierre...</div>;

  return (
    <>
      <div className="facturas-pantalla">
        <div className="cabecera-vista">
          <h2 style={{ fontSize: '1.05rem' }}>Cierre de cobro — {PERIODO.etiqueta}</h2>
          <button type="button" className="btn btn-primario" onClick={() => window.print()}>
            Imprimir / guardar PDF
          </button>
        </div>

        <div className="stat-grid cuatro">
          <div className="stat verde">
            <strong>{dinero(r.cobrado)}</strong>
            <span>Recolectado</span>
          </div>
          <div className="stat">
            <strong>{dinero(r.facturado)}</strong>
            <span>Facturado</span>
          </div>
          <div className="stat naranja">
            <strong>{dinero(r.pendiente)}</strong>
            <span>Pendiente</span>
          </div>
          <div className="stat azul">
            <strong>{r.completos}</strong>
            <span>Recibos pagados completos</span>
          </div>
        </div>

        <div className="bloque">
          <h3 style={{ marginBottom: 6, fontSize: '1rem' }}>Por zona</h3>
          {r.zonas.map((z) => (
            <p key={z.zona} style={{ fontSize: '0.9rem' }}>
              <strong>{z.zona}</strong>: {z.pagaron}/{z.recibos} pagaron • {dinero(z.cobrado)} de {dinero(z.facturado)}
            </p>
          ))}
        </div>

        <div className="bloque">
          <h3 style={{ marginBottom: 6, fontSize: '1rem' }}>Por día de cobro</h3>
          {r.dias.length === 0 ? (
            <p className="vacio">Aún no hay pagos registrados en este período.</p>
          ) : (
            r.dias.map((d) => (
              <p key={d.dia} style={{ fontSize: '0.9rem' }}>
                <strong>{diaLegible(d.dia)}</strong>: {d.pagos} pago(s) • {dinero(d.monto)}
              </p>
            ))
          )}
        </div>
      </div>

      <section className="reporte-impresion" aria-hidden="true">
        <h1>Asociación Comunal El Buen Progreso — Sistema de agua potable</h1>
        <p>
          <strong>Reporte de cierre de cobro — {PERIODO.etiqueta}</strong> · Emitido el {hoy}
        </p>

        <h2>Resumen</h2>
        <table>
          <tbody>
            <tr><td>Total recolectado</td><td>{dinero(r.cobrado)}</td></tr>
            <tr><td>Total facturado</td><td>{dinero(r.facturado)}</td></tr>
            <tr><td>Pendiente de cobro</td><td>{dinero(r.pendiente)}</td></tr>
            <tr><td>Recibos pagados completos</td><td>{r.completos}</td></tr>
            <tr><td>Recibos con pago parcial</td><td>{r.parciales}</td></tr>
            <tr><td>Recibos sin pago</td><td>{r.sinPago}</td></tr>
          </tbody>
        </table>

        <h2>Composición de lo facturado</h2>
        <table>
          <tbody>
            <tr><td>Consumo de agua</td><td>{dinero(r.cargo)}</td></tr>
            <tr><td>Deuda pendiente de meses anteriores</td><td>{dinero(r.deuda)}</td></tr>
            <tr><td>Multas</td><td>{dinero(r.multa)}</td></tr>
            <tr><td>Otros</td><td>{dinero(r.otros)}</td></tr>
            <tr><td>Subsidios o compensaciones (menos)</td><td>{r.subsidio > 0 ? '-' : ''}{dinero(r.subsidio)}</td></tr>
          </tbody>
        </table>

        <h2>Por zona</h2>
        <table>
          <thead>
            <tr><th>Zona</th><th>Recibos</th><th>Pagaron</th><th>Facturado</th><th>Cobrado</th></tr>
          </thead>
          <tbody>
            {r.zonas.map((z) => (
              <tr key={z.zona}>
                <td>{z.zona}</td><td>{z.recibos}</td><td>{z.pagaron}</td><td>{dinero(z.facturado)}</td><td>{dinero(z.cobrado)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td><td>{suma(r.zonas, (z) => z.recibos)}</td><td>{suma(r.zonas, (z) => z.pagaron)}</td>
              <td>{dinero(r.facturado)}</td><td>{dinero(suma(r.zonas, (z) => z.cobrado))}</td>
            </tr>
          </tfoot>
        </table>

        <h2>Por día de cobro</h2>
        <table>
          <thead>
            <tr><th>Fecha</th><th>Pagos</th><th>Monto</th></tr>
          </thead>
          <tbody>
            {r.dias.map((d) => (
              <tr key={d.dia}><td>{diaLegible(d.dia)}</td><td>{d.pagos}</td><td>{dinero(d.monto)}</td></tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td>Total</td><td>{suma(r.dias, (d) => d.pagos)}</td><td>{dinero(r.cobrado)}</td></tr>
          </tfoot>
        </table>

        <div className="reporte-firmas">
          <div>Elaboró</div>
          <div>Revisó</div>
        </div>
      </section>
    </>
  );
}
