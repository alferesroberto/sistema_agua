import { useCallback, useEffect, useRef, useState } from 'react';

const ZOOM_MIN = 1;
const ZOOM_MAX = 8;

const limitar = (valor, min, max) => Math.min(max, Math.max(min, valor));

/**
 * Visor de fotos a pantalla completa con zoom: rueda del mouse, pellizco en el celular,
 * doble toque/clic, botones +/−, y arrastre para moverse. Flechas del teclado cambian de foto.
 */
export default function VisorFoto({ fotos, indiceInicial = 0, titulo, onCerrar }) {
  const [indice, setIndice] = useState(indiceInicial);
  const [vista, setVista] = useState({ x: 0, y: 0, zoom: 1 });
  const punteros = useRef(new Map());
  const distanciaPrevia = useRef(null);

  const reiniciar = useCallback(() => setVista({ x: 0, y: 0, zoom: 1 }), []);

  const cambiarZoom = useCallback((factor) => {
    setVista((v) => {
      const zoom = limitar(v.zoom * factor, ZOOM_MIN, ZOOM_MAX);
      return zoom === 1 ? { x: 0, y: 0, zoom } : { ...v, zoom };
    });
  }, []);

  const irA = useCallback(
    (nuevo) => {
      setIndice((nuevo + fotos.length) % fotos.length);
      reiniciar();
    },
    [fotos.length, reiniciar]
  );

  useEffect(() => {
    function alTeclear(e) {
      if (e.key === 'Escape') onCerrar();
      else if (e.key === '+' || e.key === '=') cambiarZoom(1.4);
      else if (e.key === '-') cambiarZoom(1 / 1.4);
      else if (e.key === 'ArrowRight' && fotos.length > 1) irA(indice + 1);
      else if (e.key === 'ArrowLeft' && fotos.length > 1) irA(indice - 1);
    }
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar, cambiarZoom, irA, indice, fotos.length]);

  function alPresionar(e) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    distanciaPrevia.current = null;
  }

  function alMover(e) {
    const previo = punteros.current.get(e.pointerId);
    if (!previo) return;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      const distancia = Math.hypot(a.x - b.x, a.y - b.y);
      if (distanciaPrevia.current) cambiarZoom(distancia / distanciaPrevia.current);
      distanciaPrevia.current = distancia;
    } else if (punteros.current.size === 1) {
      const dx = e.clientX - previo.x;
      const dy = e.clientY - previo.y;
      setVista((v) => (v.zoom > 1 ? { ...v, x: v.x + dx, y: v.y + dy } : v));
    }
  }

  function alSoltar(e) {
    punteros.current.delete(e.pointerId);
    distanciaPrevia.current = null;
  }

  function alRodar(e) {
    cambiarZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2);
  }

  function alDobleClic() {
    setVista((v) => (v.zoom > 1 ? { x: 0, y: 0, zoom: 1 } : { x: 0, y: 0, zoom: 3 }));
  }

  const url = fotos[indice];

  return (
    <div className="visor-foto" role="dialog" aria-modal="true" aria-label={titulo || 'Foto del medidor'}>
      <div className="visor-barra">
        <span className="visor-titulo">
          {titulo} {fotos.length > 1 && `· foto ${indice + 1} de ${fotos.length}`}
        </span>
        <div className="visor-acciones">
          <button type="button" className="btn" onClick={() => cambiarZoom(1 / 1.4)} aria-label="Alejar">
            −
          </button>
          <span className="visor-zoom">{Math.round(vista.zoom * 100)}%</span>
          <button type="button" className="btn" onClick={() => cambiarZoom(1.4)} aria-label="Acercar">
            +
          </button>
          <button type="button" className="btn" onClick={reiniciar}>
            Ajustar
          </button>
          <a className="btn" href={url} target="_blank" rel="noreferrer">
            Original
          </a>
          <button type="button" className="btn btn-peligro-solido" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
      </div>

      <div
        className="visor-lienzo"
        onPointerDown={alPresionar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onWheel={alRodar}
        onDoubleClick={alDobleClic}
      >
        <img
          src={url}
          alt={titulo || 'Foto del medidor'}
          draggable={false}
          style={{ transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.zoom})` }}
        />
      </div>

      {fotos.length > 1 && (
        <div className="visor-nav">
          <button type="button" className="btn" onClick={() => irA(indice - 1)}>
            ‹ Anterior
          </button>
          <button type="button" className="btn" onClick={() => irA(indice + 1)}>
            Siguiente ›
          </button>
        </div>
      )}
    </div>
  );
}
