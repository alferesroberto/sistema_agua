const PREFIJO = 'RECIBO:';

/** Texto que lleva el QR del recibo: solo el número de recibo, sin datos personales ni montos. */
export const textoQr = (numeroRecibo) => `${PREFIJO}${numeroRecibo}`;

/** Número de recibo a partir de lo que leyó el escáner (o de lo que se escribió a mano). Devuelve '' si no sirve. */
export function numeroDesdeQr(texto) {
  const limpio = String(texto ?? '').trim().toUpperCase();
  const numero = limpio.startsWith(PREFIJO) ? limpio.slice(PREFIJO.length) : limpio;
  return /^[A-Z]{3}\d{2}-\d{3,4}$/.test(numero) ? numero : '';
}
