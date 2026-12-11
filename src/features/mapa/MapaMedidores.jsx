import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { el } from '../../shared/utils/dom';
import { PERIODO } from '../../shared/lib/config';

const CENTRO_POR_DEFECTO = [13.8333, -88.9833];
const COLOR_LEIDO = '#16a34a';
const COLOR_PENDIENTE = '#ea580c';

// Popup armado con nodos DOM y textContent: los nombres y números que vienen de la
// base de datos nunca se interpretan como HTML.
function crearPopup(a) {
  const leido = Boolean(a.lectura_periodo);
  const color = leido ? COLOR_LEIDO : COLOR_PENDIENTE;

  return el('div', {
    estilo: { fontFamily: 'sans-serif', fontSize: '13px' },
    hijos: [
      el('b', { texto: `No. ${a.numero_servicio} - ${a.nombre_beneficiario}` }),
      el('br'),
      el('span', { texto: `Caserío: ${a.nombre_caserio} (${a.nombre_zona})` }),
      el('br'),
      el('span', { texto: `Medidor: ${a.medidor_numero || 'S/N'}` }),
      el('br'),
      el('span', { texto: `Estado ${PERIODO.abrevMes}: ` }),
      el('b', {
        texto: leido ? `Leído (${a.lectura_periodo.lectura_actual})` : 'Pendiente',
        estilo: { color }
      })
    ]
  });
}

export default function MapaMedidores({ acometidas }) {
  const contenedorRef = useRef(null);
  const mapaRef = useRef(null);
  const capaRef = useRef(null);
  const firmaAjustadaRef = useRef(null);

  const conCoordenadas = useMemo(() => acometidas.filter((a) => a.latitud && a.longitud), [acometidas]);
  // Cambia solo cuando cambia el conjunto de puntos (otra zona, otra búsqueda), no al recargar datos.
  const firma = useMemo(() => conCoordenadas.map((a) => a.id).join(','), [conCoordenadas]);

  // El mapa se crea una sola vez.
  useEffect(() => {
    if (!contenedorRef.current) return undefined;

    const mapa = L.map(contenedorRef.current).setView(CENTRO_POR_DEFECTO, 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(mapa);

    mapaRef.current = mapa;
    capaRef.current = L.layerGroup().addTo(mapa);

    return () => {
      mapa.remove();
      mapaRef.current = null;
      capaRef.current = null;
      firmaAjustadaRef.current = null;
    };
  }, []);

  // Los marcadores se actualizan sin destruir el mapa, así se conserva el zoom y la posición.
  useEffect(() => {
    const mapa = mapaRef.current;
    const capa = capaRef.current;
    if (!mapa || !capa) return;

    capa.clearLayers();
    const puntos = [];

    conCoordenadas.forEach((a) => {
      const lat = Number(a.latitud);
      const lng = Number(a.longitud);
      const leido = Boolean(a.lectura_periodo);

      L.circleMarker([lat, lng], {
        radius: 8,
        fillColor: leido ? COLOR_LEIDO : COLOR_PENDIENTE,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9
      })
        .bindPopup(crearPopup(a))
        .addTo(capa);

      puntos.push([lat, lng]);
    });

    if (puntos.length > 0 && firmaAjustadaRef.current !== firma) {
      firmaAjustadaRef.current = firma;
      if (puntos.length === 1) mapa.setView(puntos[0], 16);
      else mapa.fitBounds(puntos, { padding: [30, 30] });
    }
  }, [conCoordenadas, firma]);

  return (
    <div>
      <div className="mapa-leyenda">
        <span>
          <b style={{ color: 'var(--exito)' }}>●</b> Leído en {PERIODO.nombreMes}
        </span>
        <span>
          <b style={{ color: 'var(--alerta)' }}>●</b> Pendiente de lectura
        </span>
        <span>(Geolocalizados: {conCoordenadas.length})</span>
      </div>
      <div ref={contenedorRef} className="mapa-canvas" />
    </div>
  );
}
