import { useState } from 'react';
import { corregirLectura } from './consultaApi';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';

/** Formulario para corregir una lectura mal digitada. Muestra cómo quedaría el consumo antes de guardar. */
export default function CorregirLectura({ fila, onGuardada, onCancelar }) {
  const notificar = useNotificar();
  const [valor, setValor] = useState(String(fila.lectura_actual));
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);

  const nueva = Number(valor);
  const valida = valor.trim() !== '' && Number.isFinite(nueva) && nueva >= 0;
  const cambia = valida && nueva !== Number(fila.lectura_actual);
  const consumoNuevo = valida ? nueva - Number(fila.lectura_anterior) : null;

  async function guardar(e) {
    e.preventDefault();
    if (!cambia || guardando) return;
    setGuardando(true);
    try {
      await corregirLectura({ lecturaId: fila.id, nuevaLectura: nueva, motivo });
      notificar.exito('Lectura corregida.');
      onGuardada();
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo corregir la lectura.'));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="corregir-lectura" onSubmit={guardar}>
      <div className="form-inline">
        <label htmlFor={`corr-${fila.id}`} className="etiqueta" style={{ flexBasis: '100%' }}>
          Lectura actual correcta (anterior: {fila.lectura_anterior})
        </label>
        <input
          id={`corr-${fila.id}`}
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
        <input
          type="text"
          maxLength={300}
          aria-label="Motivo de la corrección"
          placeholder="Motivo (ej. error de digitación)"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
      </div>
      {cambia && (
        <p className="ayuda-campo" style={{ marginTop: 6 }}>
          Consumo: {fila.consumo_m3} m³ → <strong>{consumoNuevo} m³</strong>
          {consumoNuevo < 0 ? ' (negativo: revisa el valor)' : ''}
        </p>
      )}
      <div className="form-inline">
        <button type="submit" className="btn btn-chico btn-primario" disabled={!cambia || motivo.trim().length < 3 || guardando}>
          {guardando ? 'Guardando...' : 'Guardar corrección'}
        </button>
        <button type="button" className="btn btn-chico" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
