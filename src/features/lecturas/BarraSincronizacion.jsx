export default function BarraSincronizacion({ pendientes, enLinea, sincronizando, onSincronizar, onReintentar, onDescartar }) {
  const porEnviar = pendientes.filter((p) => p.estado !== 'error');
  const conError = pendientes.filter((p) => p.estado === 'error');

  if (enLinea && porEnviar.length === 0 && conError.length === 0) return null;

  function descartar(registro) {
    if (window.confirm(`¿Descartar la lectura guardada del servicio ${registro.numeroServicio}? No se enviará y se perderá.`)) {
      onDescartar(registro.id);
    }
  }

  return (
    <div className="barra-sync" role="status" aria-live="polite">
      {!enLinea && (
        <div className="barra-sync-linea">
          <b>Sin conexión.</b> Puedes seguir tomando lecturas: se guardan en el teléfono y se envían solas cuando vuelva la señal.
        </div>
      )}

      {porEnviar.length > 0 && (
        <div className="barra-sync-linea">
          <span>
            <b>{porEnviar.length}</b> lectura(s) guardada(s) en el teléfono, pendiente(s) de enviar.
          </span>
          <button type="button" className="btn btn-chico" disabled={sincronizando || !enLinea} onClick={onSincronizar}>
            {sincronizando ? 'Enviando...' : 'Enviar ahora'}
          </button>
        </div>
      )}

      {conError.length > 0 && (
        <div className="barra-sync-errores">
          <b>No se pudieron enviar:</b>
          {conError.map((registro) => (
            <div key={registro.id} className="barra-sync-error">
              <span>
                Servicio {registro.numeroServicio} — {registro.ultimoError}
              </span>
              <span className="barra-sync-botones">
                <button type="button" className="btn btn-chico" onClick={() => onReintentar(registro.id)}>
                  Reintentar
                </button>
                <button type="button" className="btn btn-peligro btn-chico" onClick={() => descartar(registro)}>
                  Descartar
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
