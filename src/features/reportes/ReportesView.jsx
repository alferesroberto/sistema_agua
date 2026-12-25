import { useEffect, useMemo, useState } from 'react';
import { exportarLecturasCsv, exportarReporteAtencionCsv } from './exportCsv';
import { useNotificar } from '../../shared/ui/useNotificar';
import { PERIODO } from '../../shared/lib/config';
import ConfigPeriodoCard from '../periodo/ConfigPeriodoCard';
import { cargarFotosCasos } from './fotosApi';
import VisorFoto from './VisorFoto';

export default function ReportesView({ acometidasActivas, casosAtencion, totalLeidos }) {
  const notificar = useNotificar();
  const [fotos, setFotos] = useState(new Map());
  const [fechaInforme] = useState(() => new Date().toLocaleDateString('es-SV'));
  const [visor, setVisor] = useState(null); // { fotos, indice, titulo }

  const idsCasos = useMemo(() => casosAtencion.map((a) => a.id), [casosAtencion]);
  const clave = idsCasos.join(',');

  useEffect(() => {
    let vigente = true;
    cargarFotosCasos(idsCasos)
      .then((mapa) => vigente && setFotos(mapa))
      .catch(() => vigente && notificar.error('No se pudieron cargar las fotos de los casos.'));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  function exportarLecturas() {
    if (!exportarLecturasCsv(acometidasActivas)) {
      notificar.info(`Aún no hay lecturas realizadas en ${PERIODO.nombreMes.toLowerCase()} para exportar.`);
    }
  }

  function exportarAtencion() {
    if (!exportarReporteAtencionCsv(casosAtencion)) {
      notificar.info('No hay casos reportados que requieran atención.');
    }
  }

  function imprimirInforme() {
    if (casosAtencion.length === 0) {
      notificar.info('No hay casos reportados para imprimir.');
      return;
    }
    window.print();
  }

  return (
    <>
    <div className="reportes reportes-pantalla">
      <div className="bloque">
        <h3 style={{ marginBottom: 8, fontSize: '1rem' }}>Exportar Lecturas Realizadas ({PERIODO.nombreMes})</h3>
        <p style={{ marginBottom: 12, fontSize: '0.85rem', color: 'var(--texto-suave)' }}>
          Descarga el archivo CSV listo para abrir en Excel con ID, Nombre Completo del Beneficiario, Zona, Caserío,
          Lecturas y Consumo en m³.
        </p>
        <button type="button" className="btn btn-primario" onClick={exportarLecturas}>
          Descargar Excel / CSV de Lecturas ({totalLeidos})
        </button>
      </div>

      <div className="bloque alerta">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <h3 style={{ fontSize: '1rem' }}>Casos que Requieren Atención ({casosAtencion.length})</h3>
          {casosAtencion.length > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn btn-primario" onClick={imprimirInforme}>
                Informe con fotos
              </button>
              <button type="button" className="btn btn-peligro-solido" onClick={exportarAtencion}>
                Exportar
              </button>
            </div>
          )}
        </div>

        {casosAtencion.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: 'var(--peligro-texto)' }}>
            No se han reportado novedades o medidores dañados en {PERIODO.nombreMes.toLowerCase()}.
          </p>
        ) : (
          casosAtencion.map((a) => (
            <div key={a.id} className="caso">
              <div style={{ fontWeight: 'bold', color: 'var(--peligro-texto)' }}>
                No. {a.numero_servicio} — {a.nombre_beneficiario} ({a.lectura_periodo.estado_medidor_reportado})
              </div>
              <div style={{ color: 'var(--texto-suave)', marginTop: 2 }}>
                {a.nombre_zona} • {a.nombre_caserio} • Medidor: {a.medidor_numero || 'S/N'}
              </div>
              {a.lectura_periodo.observaciones && (
                <div style={{ marginTop: 4, fontStyle: 'italic' }}>"{a.lectura_periodo.observaciones}"</div>
              )}
              {(fotos.get(a.id) ?? []).length > 0 && (
                <div className="caso-fotos">
                  {fotos.get(a.id).map((url, i) => (
                    <button
                      key={url}
                      type="button"
                      className="caso-foto"
                      aria-label={`Ver foto ${i + 1} con zoom`}
                      onClick={() =>
                        setVisor({
                          fotos: fotos.get(a.id),
                          indice: i,
                          titulo: `No. ${a.numero_servicio} — ${a.nombre_beneficiario}`
                        })
                      }
                    >
                      <img src={url} alt={`Foto ${i + 1} del medidor`} loading="lazy" />
                      <span>🔍 Ver / zoom</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <ConfigPeriodoCard />

      {visor && <VisorFoto fotos={visor.fotos} indiceInicial={visor.indice} titulo={visor.titulo} onCerrar={() => setVisor(null)} />}
    </div>

    <section className="informe-atencion" aria-hidden="true">
      <h1>Informe de casos que requieren atención — {PERIODO.nombreMes} {PERIODO.anio}</h1>
      <p className="informe-sub">
        {casosAtencion.length} caso(s). Generado el {fechaInforme}.
      </p>
      {casosAtencion.map((a) => (
        <article key={a.id} className="informe-caso">
          <h2>
            No. {a.numero_servicio} — {a.nombre_beneficiario}
          </h2>
          <p>
            {a.nombre_zona} · {a.nombre_caserio} · Medidor: {a.medidor_numero || 'S/N'} · Estado reportado:{' '}
            <strong>{a.lectura_periodo.estado_medidor_reportado}</strong> · Lectura: {a.lectura_periodo.lectura_actual}
          </p>
          <p>
            <strong>Detalle:</strong> {a.lectura_periodo.observaciones || 'Marcado para revisión'}
          </p>
          <div className="informe-fotos">
            {(fotos.get(a.id) ?? []).map((url, i) => (
              <img key={url} src={url} alt={`Foto ${i + 1} del medidor ${a.numero_servicio}`} loading="eager" />
            ))}
          </div>
        </article>
      ))}
    </section>
    </>
  );
}
