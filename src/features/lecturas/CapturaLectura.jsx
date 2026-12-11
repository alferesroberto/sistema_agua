import OrdenRutaPanel from '../ruta/OrdenRutaPanel';
import { useCaptura } from './useCaptura';
import { ESTADOS_MEDIDOR, PERIODO } from '../../shared/lib/config';

export default function CapturaLectura({ acometida, acometidas, onVolver, onGuardado, onToggleActivo, onUbicarEnRuta }) {
  const captura = useCaptura(acometida, { onGuardado });
  const { gps } = captura;

  return (
    <div className="captura">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn" onClick={onVolver}>
          &larr; Volver al listado
        </button>
        <button
          type="button"
          className="btn btn-peligro"
          onClick={() => onToggleActivo(acometida.id, acometida.activo !== false)}
        >
          Desactivar acometida
        </button>
      </div>

      <div className="ficha-servicio">
        <div className="codigo">
          Ruta #{acometida.orden_ruta ?? '—'} · Servicio No. {acometida.numero_servicio} | Medidor:{' '}
          {acometida.medidor_numero || 'S/N'}
        </div>
        <h3>{acometida.nombre_beneficiario}</h3>
        <div style={{ fontSize: '0.85rem', color: 'var(--texto-suave)' }}>
          {acometida.nombre_zona} — Caserío: <b>{acometida.nombre_caserio}</b>
        </div>
        <div className="ficha-base">
          Lectura Anterior ({PERIODO.nombreMesAnterior}): <b>{acometida.lectura_base}</b>
        </div>
      </div>

      <OrdenRutaPanel acometida={acometida} acometidas={acometidas} onUbicar={onUbicarEnRuta} />

      <form onSubmit={captura.guardar} className="form-col">
        <div>
          <label className="bloque" htmlFor="lectura-actual">
            Lectura Actual ({PERIODO.etiqueta}): *
          </label>
          <input
            id="lectura-actual"
            type="number"
            step="any"
            min="0"
            inputMode="decimal"
            required
            value={captura.lectura}
            onChange={(e) => captura.setLectura(e.target.value)}
            placeholder={`Mayor o igual a ${acometida.lectura_base}`}
            style={{ fontSize: '1.1rem' }}
          />
          {captura.consumo !== null && (
            <div className={captura.menorQueBase ? 'consumo-alerta' : 'consumo-ok'} role={captura.menorQueBase ? 'alert' : undefined}>
              Consumo calculado: {captura.consumo} m³
              {captura.menorQueBase &&
                ' — la lectura es menor que la anterior. Confirma el número o marca el caso para revisión.'}
            </div>
          )}
        </div>

        <div>
          <label className="bloque" htmlFor="estado-medidor">
            Estado del Medidor:
          </label>
          <select
            id="estado-medidor"
            value={captura.estadoMedidor}
            onChange={(e) => captura.setEstadoMedidor(e.target.value)}
          >
            {ESTADOS_MEDIDOR.map((estado) => (
              <option key={estado.valor} value={estado.valor}>
                {estado.etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div className="caja-suave">
          <label className="check-fila">
            <input
              type="checkbox"
              checked={captura.actualizarGps}
              onChange={(e) => captura.cambiarActualizarGps(e.target.checked)}
              style={{ width: 'auto' }}
            />
            {acometida.latitud
              ? 'Actualizar ubicación GPS (medidor movido)'
              : 'Registrar ubicación GPS (Primera lectura)'}
          </label>

          {captura.actualizarGps ? (
            <div style={{ marginTop: 6 }}>
              {gps.obteniendo ? (
                <span>Obteniendo coordenadas satelitales...</span>
              ) : gps.coords?.lat ? (
                <span>
                  GPS listo: <b>{gps.coords.lat}, {gps.coords.lng}</b>
                  {gps.coords.precision != null && <> (±{gps.coords.precision}m)</>}{' '}
                  <button type="button" className="btn" onClick={gps.capturar} style={{ marginLeft: 6, fontSize: '0.75rem' }}>
                    Recalibrar
                  </button>
                </span>
              ) : (
                <button type="button" className="btn" onClick={gps.capturar}>
                  Obtener GPS ahora
                </button>
              )}
            </div>
          ) : (
            <div style={{ marginTop: 4, color: 'var(--texto-suave)' }}>
              Ubicación guardada previamente: {acometida.latitud}, {acometida.longitud}
            </div>
          )}
        </div>

        <div className="fotos-grid">
          <div>
            <label className="bloque" htmlFor="foto-1" style={{ fontSize: '0.85rem' }}>
              Foto 1 (Lectura {PERIODO.abrevMes}):
            </label>
            <input
              id="foto-1"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(e) => captura.setFoto1(e.target.files[0] ?? null)}
            />
          </div>
          <div>
            <label className="bloque" htmlFor="foto-2" style={{ fontSize: '0.85rem' }}>
              Foto 2 (Caja / Entorno):
            </label>
            <input
              id="foto-2"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(e) => captura.setFoto2(e.target.files[0] ?? null)}
            />
          </div>
        </div>

        <div className={captura.requiereAtencion ? 'caja-alerta' : 'caja-suave'}>
          <label className="check-fila" style={{ color: captura.requiereAtencion ? 'var(--peligro-texto)' : undefined }}>
            <input
              type="checkbox"
              checked={captura.requiereAtencion}
              onChange={(e) => captura.setRequiereAtencion(e.target.checked)}
              style={{ width: 'auto' }}
            />
            Reportar caso que requiere atención / revisión
          </label>

          <textarea
            value={captura.observaciones}
            onChange={(e) => captura.setObservaciones(e.target.value)}
            rows={2}
            maxLength={1000}
            aria-label="Observaciones"
            placeholder={
              captura.requiereAtencion
                ? 'Describe el problema (ej. fuga, medidor enterrado, difícil acceso, posible fraude)...'
                : 'Observaciones opcionales...'
            }
            required={captura.requiereAtencion}
            style={{ marginTop: 8 }}
          />
        </div>

        <button type="submit" className="btn btn-exito" disabled={captura.guardando}>
          {captura.guardando ? 'Guardando lectura y fotos...' : `Guardar Lectura de ${PERIODO.nombreMes}`}
        </button>
      </form>
    </div>
  );
}
