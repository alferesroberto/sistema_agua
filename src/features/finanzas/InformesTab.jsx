import { useState } from 'react';
import InformeHoja from './InformeHoja';
import { cargarConciliacion, cargarDirectivas, cargarInforme } from './api';
import { MESES, mesActual, mesesDeTrimestre, rangoMes } from './util';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

const ORGANOS = { adesco: 'ADESCO', comision_tecnica: 'Comisión Técnica' };

function firmantesEn(periodos, fecha, organos) {
  const lista = [];
  for (const organo of organos) {
    const p = periodos.find((x) => x.organo === organo && x.fecha_inicio <= fecha && x.fecha_fin >= fecha);
    const nombre = (rol) => p?.miembros.find((m) => m.rol_firma === rol)?.nombre ?? '';
    lista.push({ organo, etiqueta: ORGANOS[organo], presidente: nombre('presidente'), tesorero: nombre('tesorero'), sinPeriodo: !p });
  }
  return lista;
}

/** Informe financiero mensual o trimestral (3 informes mensuales + consolidado) listo para imprimir. */
export default function InformesTab({ cuentas }) {
  const notificar = useNotificar();
  const [modo, setModo] = useState('mes');
  const [mes, setMes] = useState(mesActual);
  const [anio, setAnio] = useState(() => Number(mesActual().slice(0, 4)));
  const [trimestre, setTrimestre] = useState(() => Math.ceil(Number(mesActual().slice(5)) / 3));
  const [organo, setOrgano] = useState('adesco');
  const [cargando, setCargando] = useState(false);
  const [hojas, setHojas] = useState(null);

  async function generar() {
    setCargando(true);
    setHojas(null);
    try {
      const periodos = await cargarDirectivas();
      const organos = organo === 'ambos' ? ['adesco', 'comision_tecnica'] : [organo];
      const corrientes = cuentas.filter((c) => c.tipo === 'corriente' && c.activa);
      const meses = modo === 'mes' ? [mes] : mesesDeTrimestre(anio, trimestre);

      const mensuales = await Promise.all(
        meses.map(async (ym) => {
          const r = rangoMes(ym);
          const [informe, concs] = await Promise.all([
            cargarInforme(r.desde, r.hasta),
            Promise.all(
              corrientes.map(async (c) => {
                const x = await cargarConciliacion(c.id, r.anio, r.mes);
                return { ...x, cuentaNombre: `${c.nombre}${c.numero ? ` No. ${c.numero}` : ''}`, mes: r.mes, anio: r.anio };
              })
            )
          ]);
          return {
            clave: ym,
            titulo: { tipo: 'MENSUAL', etiqueta: `MES: ${MESES[r.mes - 1]} ${r.anio}` },
            informe,
            conciliaciones: concs,
            firmantes: firmantesEn(periodos, r.hasta, organos)
          };
        })
      );

      const lista = [...mensuales];
      if (modo === 'trimestre') {
        const ini = rangoMes(meses[0]);
        const fin = rangoMes(meses[2]);
        const consolidado = await cargarInforme(ini.desde, fin.hasta);
        lista.push({
          clave: 'consolidado',
          titulo: { tipo: 'TRIMESTRAL', etiqueta: `TRIMESTRE ${trimestre}: ${MESES[ini.mes - 1]} a ${MESES[fin.mes - 1]} ${anio}` },
          informe: consolidado,
          conciliaciones: [],
          firmantes: firmantesEn(periodos, fin.hasta, organos)
        });
      }
      setHojas(lista);
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudo generar el informe.'));
    } finally {
      setCargando(false);
    }
  }

  const sinFirmantes = hojas?.some((h) => h.firmantes.some((f) => f.sinPeriodo));

  return (
    <div className="fin-bloque">
      <div className="finanzas-pantalla">
        <div className="form-inline">
          <select aria-label="Tipo de informe" value={modo} onChange={(e) => { setModo(e.target.value); setHojas(null); }}>
            <option value="mes">Informe mensual</option>
            <option value="trimestre">Informe trimestral</option>
          </select>
          {modo === 'mes' ? (
            <input type="month" aria-label="Mes" value={mes} min="2026-01" onChange={(e) => { setMes(e.target.value); setHojas(null); }} />
          ) : (
            <>
              <input type="number" aria-label="Año" min="2026" max="2100" value={anio} onChange={(e) => { setAnio(Number(e.target.value)); setHojas(null); }} />
              <select aria-label="Trimestre" value={trimestre} onChange={(e) => { setTrimestre(Number(e.target.value)); setHojas(null); }}>
                <option value={1}>Trimestre 1 (ene–mar)</option>
                <option value={2}>Trimestre 2 (abr–jun)</option>
                <option value={3}>Trimestre 3 (jul–sep)</option>
                <option value={4}>Trimestre 4 (oct–dic)</option>
              </select>
            </>
          )}
          <select aria-label="Quién firma" value={organo} onChange={(e) => { setOrgano(e.target.value); setHojas(null); }}>
            <option value="adesco">Firma: ADESCO</option>
            <option value="comision_tecnica">Firma: Comisión Técnica</option>
            <option value="ambos">Firman: ambos órganos</option>
          </select>
        </div>
        <div className="form-inline">
          <button type="button" className="btn btn-primario" onClick={generar} disabled={cargando}>{cargando ? 'Generando...' : 'Generar informe'}</button>
          {hojas && <button type="button" className="btn" onClick={() => window.print()}>Imprimir / guardar PDF</button>}
        </div>
        {sinFirmantes && (
          <p className="fin-alerta" role="status">
            No hay un período de directiva registrado que cubra esa fecha: las firmas salen en blanco. Regístralo en la pestaña Directivas.
          </p>
        )}
      </div>

      {hojas && (
        <div className="informe-fin">
          {hojas.map((h) => (
            <InformeHoja key={h.clave} titulo={h.titulo} informe={h.informe} firmantes={h.firmantes} conciliaciones={h.conciliaciones} />
          ))}
        </div>
      )}
    </div>
  );
}
