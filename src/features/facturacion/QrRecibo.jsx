import QRCode from 'qrcode';
import { textoQr } from './qr';

/** QR dibujado como SVG (vectorial: imprime nítido a cualquier resolución). */
export default function QrRecibo({ numeroRecibo }) {
  const { modules } = QRCode.create(textoQr(numeroRecibo), { errorCorrectionLevel: 'M' });
  const tam = modules.size;
  const celdas = [];
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      if (modules.get(x, y)) celdas.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return (
    <svg
      className="qr-recibo"
      viewBox={`-2 -2 ${tam + 4} ${tam + 4}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Código QR del recibo ${numeroRecibo}`}
    >
      <rect x="-2" y="-2" width={tam + 4} height={tam + 4} fill="#fff" />
      <path d={celdas.join('')} fill="#000" />
    </svg>
  );
}
