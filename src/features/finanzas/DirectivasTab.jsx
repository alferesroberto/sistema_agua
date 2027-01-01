import { useCallback, useEffect, useState } from 'react';
import { borrarMiembro, borrarPeriodoDirectiva, cargarDirectivas, guardarMiembro, guardarPeriodoDirectiva } from './api';
import { fechaLegible } from './util';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';
import { hoyElSalvador } from '../periodo/calculo';

const ORGANOS = { adesco: 'ADESCO', comision_tecnica: 'Comisión Técnica' };
const ROLES = { presidente: 'Presidente(a) — firma', tesorero: 'Tesorero(a) — firma', otro: 'Otro cargo' };

/** Dos años exactos menos un día a partir del inicio. */
function finDosAnios(inicio) {
  const d = new Date(`${inicio}T12:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 2);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Períodos de trabajo (2 años) de la ADESCO y de la Comisión Técnica, con sus miembros. De aquí salen las firmas. */
export default function DirectivasTab() {
  const notificar = useNotificar();
  const [periodos, setPeriodos] = useState(null);
  const [nuevo, setNuevo] = useState(null); // formulario de período
  const [miembroDe, setMiembroDe] = useState(null); // id del período al que se agrega un miembro
  const [mForm, setMForm] = useState({ cargo: '', nombre: '', rol_firma: 'otro' });

  const cargar = useCallback(async () => {
    try {
      setPeriodos(await cargarDirectivas());
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudieron cargar las directivas.'));
      setPeriodos([]);
    }
  }, [notificar]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function accion(fn, exito) {
    try {
      await fn();
      if (exito) notificar.exito(exito);
      await cargar();
      return true;
    } catch (e) {
      notificar.error(mensajeDeError(e, 'No se pudo guardar.'));
      return false;
    }
  }

  function abrirNuevo() {
    const inicio = hoyElSalvador();
    setNuevo({ organo: 'adesco', fecha_inicio: inicio, fecha_fin: finDosAnios(inicio), acta: '' });
  }

  if (!periodos) return <p className="vacio">Cargando...</p>;

  return (
    <div className="fin-bloque">
      <p className="ayuda-campo">
        Cada órgano trabaja períodos de dos años; al reelegir o elegir nuevos candidatos en asamblea se registra un período nuevo. El informe toma
        al presidente y al tesorero del período que cubre el mes que se informa.
      </p>
      <div className="form-inline">
        <button type="button" className="btn btn-primario" onClick={abrirNuevo}>+ Nuevo período</button>
      </div>

      {nuevo && (
        <form
          className="fin-bloque-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await accion(() => guardarPeriodoDirectiva(nuevo), 'Período registrado.')) setNuevo(null);
          }}
        >
          <select aria-label="Órgano" value={nuevo.organo} onChange={(e) => setNuevo({ ...nuevo, organo: e.target.value })}>
            {Object.entries(ORGANOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <label className="etiqueta" htmlFor="dp-ini">Inicio</label>
          <input id="dp-ini" type="date" required value={nuevo.fecha_inicio} onChange={(e) => setNuevo({ ...nuevo, fecha_inicio: e.target.value, fecha_fin: e.target.value ? finDosAnios(e.target.value) : '' })} />
          <label className="etiqueta" htmlFor="dp-fin">Fin</label>
          <input id="dp-fin" type="date" required value={nuevo.fecha_fin} onChange={(e) => setNuevo({ ...nuevo, fecha_fin: e.target.value })} />
          <input type="text" maxLength={120} aria-label="Acta de asamblea" placeholder="Acta o referencia de la asamblea (opcional)" value={nuevo.acta} onChange={(e) => setNuevo({ ...nuevo, acta: e.target.value })} />
          <div className="form-inline">
            <button type="submit" className="btn btn-primario">Guardar período</button>
            <button type="button" className="btn" onClick={() => setNuevo(null)}>Cancelar</button>
          </div>
        </form>
      )}

      {periodos.length === 0 && <p className="vacio">Aún no hay períodos. Registra el actual de cada órgano para que salgan las firmas en los informes.</p>}

      {periodos.map((p) => (
        <article key={p.id} className="tarjeta fin-periodo">
          <h3 className="tarjeta-titulo">{ORGANOS[p.organo]} · {fechaLegible(p.fecha_inicio)} al {fechaLegible(p.fecha_fin)}</h3>
          {p.acta && <p className="ayuda-campo">{p.acta}</p>}
          <ul className="fin-miembros">
            {[...p.miembros].sort((a, b) => a.orden - b.orden || a.id - b.id).map((m) => (
              <li key={m.id}>
                <span><strong>{m.cargo}</strong>: {m.nombre}{m.rol_firma !== 'otro' ? ' ✍' : ''}</span>
                <button type="button" className="btn btn-chico btn-peligro" onClick={() => window.confirm(`¿Quitar a ${m.nombre}?`) && accion(() => borrarMiembro(m.id))}>Quitar</button>
              </li>
            ))}
            {p.miembros.length === 0 && <li className="vacio">Sin miembros todavía.</li>}
          </ul>

          {miembroDe === p.id ? (
            <form
              className="fin-bloque-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const orden = p.miembros.length + 1;
                if (await accion(() => guardarMiembro({ ...mForm, periodo_id: p.id, orden }), 'Miembro agregado.')) {
                  setMForm({ cargo: '', nombre: '', rol_firma: 'otro' });
                  setMiembroDe(null);
                }
              }}
            >
              <select aria-label="Función" value={mForm.rol_firma} onChange={(e) => setMForm({ ...mForm, rol_firma: e.target.value, cargo: mForm.cargo || (e.target.value === 'presidente' ? 'Presidente' : e.target.value === 'tesorero' ? 'Tesorero' : '') })}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input type="text" required minLength={2} maxLength={60} aria-label="Cargo" placeholder="Cargo (ej. Secretaria, Vocal)" value={mForm.cargo} onChange={(e) => setMForm({ ...mForm, cargo: e.target.value })} />
              <input type="text" required minLength={3} maxLength={120} aria-label="Nombre completo" placeholder="Nombre completo" value={mForm.nombre} onChange={(e) => setMForm({ ...mForm, nombre: e.target.value })} />
              <div className="form-inline">
                <button type="submit" className="btn btn-primario">Agregar</button>
                <button type="button" className="btn" onClick={() => setMiembroDe(null)}>Cancelar</button>
              </div>
            </form>
          ) : (
            <div className="form-inline">
              <button type="button" className="btn btn-chico" onClick={() => setMiembroDe(p.id)}>+ Miembro</button>
              <button type="button" className="btn btn-chico btn-peligro" onClick={() => window.confirm('¿Borrar este período y sus miembros?') && accion(() => borrarPeriodoDirectiva(p.id), 'Período borrado.')}>Borrar período</button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
