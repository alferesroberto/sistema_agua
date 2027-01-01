import { hoyElSalvador } from '../periodo/calculo';

export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export const mesActual = () => hoyElSalvador().slice(0, 7);

/** 'YYYY-MM' → fechas de inicio y fin del mes. */
export function rangoMes(ym) {
  const [anio, mes] = ym.split('-').map(Number);
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const mm = String(mes).padStart(2, '0');
  return { anio, mes, desde: `${anio}-${mm}-01`, hasta: `${anio}-${mm}-${String(ultimo).padStart(2, '0')}` };
}

/** Trimestre 1..4 de un año → sus tres meses ('YYYY-MM'). */
export function mesesDeTrimestre(anio, trimestre) {
  return [0, 1, 2].map((i) => `${anio}-${String((trimestre - 1) * 3 + i + 1).padStart(2, '0')}`);
}

export const ETIQUETA_TIPO = { ahorro: 'Ahorros', corriente: 'Corriente', caja_chica: 'Caja chica', otra: 'Otra' };

export const fechaLegible = (ymd) => (ymd ? new Date(`${ymd}T12:00:00Z`).toLocaleDateString('es-SV', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }) : '');

/** Suma de dos informes mensuales ya cargados no se hace en el cliente: el consolidado lo calcula la base. */
export const num = (v) => Number(v ?? 0);

/** Un cheque es un egreso con número de documento en una cuenta de banco. */
export const esBanco = (cuenta) => cuenta && cuenta.tipo !== 'caja_chica';
