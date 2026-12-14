export const dinero = (n) => `$${Number(n ?? 0).toFixed(2)}`;

/** Valor de la columna "VALOR (U.S. $)" del recibo: 6.20, o "-" cuando es cero (como en el Excel). */
export const valorRecibo = (n) => (Number(n ?? 0) === 0 ? '-' : Number(n).toFixed(2));

export function fechaCorta(iso) {
  if (!iso) return '';
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-SV', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
}
