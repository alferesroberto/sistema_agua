import { useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';
import { numeroDesdeQr } from './qr';

/** Ventana con la cámara para leer el QR del recibo. También permite escribir el número a mano. */
export default function EscanerCobro({ onNumero, onCerrar }) {
  const videoRef = useRef(null);
  const [error, setError] = useState('');
  const [manual, setManual] = useState('');
  const [invalido, setInvalido] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    let terminado = false;

    const escaner = new QrScanner(
      video,
      (resultado) => {
        const numero = numeroDesdeQr(resultado.data);
        if (!numero || terminado) return;
        terminado = true;
        escaner.stop();
        onNumero(numero);
      },
      { preferredCamera: 'environment', maxScansPerSecond: 8, highlightScanRegion: true, returnDetailedScanResult: true }
    );

    escaner.start().catch(() => {
      setError('No se pudo abrir la cámara. Revisa el permiso del navegador o escribe el número del recibo.');
    });

    return () => {
      terminado = true;
      escaner.stop();
      escaner.destroy();
    };
  }, [onNumero]);

  function enviarManual(e) {
    e.preventDefault();
    const numero = numeroDesdeQr(manual);
    setInvalido(!numero);
    if (numero) onNumero(numero);
  }

  return (
    <div className="modal-fondo" role="dialog" aria-modal="true" aria-label="Escanear recibo">
      <div className="modal-caja">
        <div className="cabecera-vista">
          <h3 style={{ fontSize: '1.05rem' }}>Escanear recibo</h3>
          <button type="button" className="btn btn-chico" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
        <div className="escaner-video">
          <video ref={videoRef} muted playsInline />
        </div>
        {error && <p className="vacio" role="alert">{error}</p>}
        <p className="ayuda-campo">Apunta la cámara al código QR del recibo.</p>
        <form className="form-inline" onSubmit={enviarManual}>
          <input
            type="text"
            aria-label="Número de recibo"
            placeholder="O escribe el número (ej. DIC26-025)"
            value={manual}
            onChange={(e) => {
              setManual(e.target.value);
              setInvalido(false);
            }}
          />
          <button type="submit" className="btn btn-chico btn-primario">
            Buscar
          </button>
          {invalido && <small className="ayuda-campo" style={{ flexBasis: '100%' }}>Ese número de recibo no tiene el formato correcto.</small>}
        </form>
      </div>
    </div>
  );
}
