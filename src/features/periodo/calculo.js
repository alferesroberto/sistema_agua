const MS_DIA = 86400000;

/** Fecha de hoy en El Salvador como 'AAAA-MM-DD'. */
export function hoyElSalvador(ahora = new Date()) {
  return ahora.toLocaleDateString('en-CA', { timeZone: 'America/El_Salvador' });
}

const aMs = (fecha) => Date.parse(`${fecha}T00:00:00Z`);
const sumarDias = (fecha, dias) => new Date(aMs(fecha) + dias * MS_DIA).toISOString().slice(0, 10);

/**
 * De la lista de períodos elige el vigente (el último que ya empezó) y dice si la ventana
 * de lectura sigue abierta. Si aún no empezó ninguno, devuelve el próximo.
 */
export function resolverPeriodo(periodos, hoy = hoyElSalvador()) {
  const ordenados = [...periodos].sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio));
  const iniciados = ordenados.filter((p) => p.fecha_inicio <= hoy);
  const proximo = ordenados.find((p) => p.fecha_inicio > hoy) ?? null;

  const vigente = iniciados.at(-1) ?? null;
  if (!vigente) return { vigente: null, abierto: false, fin: null, proximoInicio: proximo?.fecha_inicio ?? null };

  const fin = sumarDias(vigente.fecha_inicio, vigente.dias_lectura - 1);
  return { vigente, abierto: hoy <= fin, fin, proximoInicio: proximo?.fecha_inicio ?? null };
}

export function formatearFecha(fecha) {
  if (!fecha) return '';
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-SV', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}
