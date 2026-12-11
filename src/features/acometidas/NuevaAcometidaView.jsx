import { useState } from 'react';
import { crearAcometida } from './api';
import { mensajeDeError } from '../../shared/lib/errores';
import { useGps } from '../../shared/hooks/useGps';
import { useNotificar } from '../../shared/ui/useNotificar';

const PATRON_DUI = /^\d{8}-?\d$/;

export default function NuevaAcometidaView({ zonas, caserios, onGuardado, onCancelar }) {
  const notificar = useNotificar();
  const gps = useGps();

  const [nombre, setNombre] = useState('');
  const [dui, setDui] = useState('');
  const [zonaId, setZonaId] = useState('');
  const [caserioId, setCaserioId] = useState('');
  const [medidor, setMedidor] = useState('');
  const [lecturaBase, setLecturaBase] = useState('0');
  const [ordenRuta, setOrdenRuta] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const caseriosDeZona = zonaId ? caserios.filter((c) => String(c.zona_id) === zonaId) : [];

  function cambiarZona(id) {
    setZonaId(id);
    const primero = caserios.find((c) => String(c.zona_id) === id);
    setCaserioId(primero ? String(primero.id) : '');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const caserio = caseriosDeZona.find((c) => String(c.id) === caserioId);
    if (nombre.trim().length < 3 || !caserio) {
      setError('Por favor completa el nombre y la zona/caserío.');
      return;
    }
    if (dui.trim() && !PATRON_DUI.test(dui.trim())) {
      setError('El DUI debe tener 9 dígitos (ej. 01234567-8).');
      return;
    }
    const base = Number(lecturaBase);
    if (!Number.isFinite(base) || base < 0) {
      setError('La lectura inicial no puede ser negativa.');
      return;
    }

    setGuardando(true);
    try {
      const resultado = await crearAcometida({
        nombre: nombre.trim(),
        dui: dui.trim(),
        caserioId: caserio.id,
        medidor: medidor.trim(),
        lecturaBase: base,
        ordenRuta: ordenRuta === '' ? null : Math.round(Number(ordenRuta)),
        latitud: gps.coords?.lat ?? null,
        longitud: gps.coords?.lng ?? null
      });

      notificar.exito(`Acometida registrada ${resultado?.numero_servicio ? ` con el número de servicio ${resultado.numero_servicio}` : ""}.`);
      onGuardado?.();
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo guardar la acometida. Intenta de nuevo.'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="vista-nueva">
      <div className="cabecera-vista">
        <h2>+ Nueva Acometida</h2>
        {onCancelar && (
          <button type="button" className="btn" onClick={onCancelar}>
            Volver
          </button>
        )}
      </div>

      {error && (
        <div className="error-caja" role="alert" style={{ marginBottom: 12 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-col">
        <div>
          <label className="etiqueta" htmlFor="nueva-nombre">
            Nombre Completo del Beneficiario *
          </label>
          <input
            id="nueva-nombre"
            type="text"
            required
            maxLength={200}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Juan Carlos Pérez"
          />
        </div>

        <div>
          <label className="etiqueta" htmlFor="nueva-dui">
            DUI (opcional)
          </label>
          <input
            id="nueva-dui"
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={dui}
            onChange={(e) => setDui(e.target.value)}
            placeholder="01234567-8"
            autoComplete="off"
          />
        </div>

        <div className="fila-campos">
          <div>
            <label className="etiqueta" htmlFor="nueva-zona">
              Zona *
            </label>
            <select id="nueva-zona" required value={zonaId} onChange={(e) => cambiarZona(e.target.value)}>
              <option value="">Seleccione zona...</option>
              {zonas.map((z) => (
                <option key={z.id} value={String(z.id)}>
                  {z.nombre_zona}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="etiqueta" htmlFor="nueva-caserio">
              Caserío *
            </label>
            <select
              id="nueva-caserio"
              required
              value={caserioId}
              onChange={(e) => setCaserioId(e.target.value)}
              disabled={!zonaId}
            >
              {caseriosDeZona.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.nombre_caserio}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="fila-campos">
          <div>
            <label className="etiqueta" htmlFor="nueva-medidor">
              N° de Medidor
            </label>
            <input
              id="nueva-medidor"
              type="text"
              maxLength={50}
              value={medidor}
              onChange={(e) => setMedidor(e.target.value)}
              placeholder="Ej. 245890"
            />
          </div>

          <div>
            <label className="etiqueta" htmlFor="nueva-base">
              Lectura Inicial Base
            </label>
            <input
              id="nueva-base"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={lecturaBase}
              onChange={(e) => setLecturaBase(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="etiqueta" htmlFor="nueva-orden">
            Orden en Ruta (opcional)
          </label>
          <input
            id="nueva-orden"
            type="number"
            step="1"
            inputMode="numeric"
            value={ordenRuta}
            onChange={(e) => setOrdenRuta(e.target.value)}
            placeholder="Si lo dejas vacío, se usa el número de servicio"
          />
          <div className="ayuda-campo">El número de servicio se asigna automáticamente al guardar.</div>
        </div>

        <div className="caja-gps">
          <button type="button" className="btn btn-gps" onClick={gps.capturar} disabled={gps.obteniendo}>
            📍 Capturar Ubicación GPS Actual
          </button>
          {gps.obteniendo && <div className="ayuda-campo">Obteniendo ubicación...</div>}
          {gps.coords && !gps.obteniendo && (
            <div className="ayuda-campo">
              Ubicación lista ({gps.coords.lat.toFixed(5)}, {gps.coords.lng.toFixed(5)}) · ±{gps.coords.precision} m
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-exito" disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar Nueva Acometida'}
        </button>
      </form>
    </div>
  );
}
