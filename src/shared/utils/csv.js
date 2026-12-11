/**
 * Convierte un valor en una celda CSV segura:
 * - Los números se escriben tal cual.
 * - El texto va entre comillas y, si empieza con = + - @ (o tab / retorno),
 *   se antepone un apóstrofo para que Excel no lo ejecute como fórmula.
 */
export function celdaCsv(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor);

  let texto = String(valor ?? '');
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
}

export function descargarCsv(nombreArchivo, encabezados, filas) {
  const lineas = [encabezados, ...filas].map((fila) => fila.map(celdaCsv).join(','));
  const contenido = '﻿' + lineas.join('\n');

  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}
