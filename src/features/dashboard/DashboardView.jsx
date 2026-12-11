import { useMemo } from 'react';
import { avancePorCaserio } from '../acometidas/padron';
import { PERIODO } from '../../shared/lib/config';

export default function DashboardView({ acometidasActivas, resumen }) {
  const porCaserio = useMemo(() => avancePorCaserio(acometidasActivas), [acometidasActivas]);

  return (
    <div>
      <div className="stat-grid">
        <div className="stat azul">
          <strong>{resumen.totalActivos}</strong>
          <span>Activos en Ruta</span>
        </div>
        <div className="stat verde">
          <strong>{resumen.totalLeidos}</strong>
          <span>Leídos {PERIODO.abrevMes}</span>
        </div>
        <div className="stat naranja">
          <strong>{resumen.totalPendientes}</strong>
          <span>Faltantes</span>
        </div>
      </div>

      <div className="progreso">
        <div className="progreso-head">
          <span>Progreso General de {PERIODO.nombreMes}</span>
          <span>{resumen.porcentajeAvance}%</span>
        </div>
        <div
          className="barra"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={resumen.porcentajeAvance}
        >
          <span style={{ width: `${resumen.porcentajeAvance}%` }} />
        </div>
      </div>

      <h3 style={{ fontSize: '1rem', marginBottom: 10 }}>Avance por Caserío</h3>
      {porCaserio.map((c) => {
        const pct = c.total > 0 ? Math.round((c.leidos / c.total) * 100) : 0;

        return (
          <div key={c.id} className="zona-card">
            <div className="progreso-head" style={{ fontSize: '0.9rem' }}>
              <div>
                <b>{c.nombre}</b>
                <div style={{ fontSize: '0.75rem', color: 'var(--texto-suave)', fontWeight: 400 }}>{c.zona}</div>
              </div>
              <span>
                {c.leidos} / {c.total} ({pct}%)
              </span>
            </div>
            <div className="barra azul">
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
