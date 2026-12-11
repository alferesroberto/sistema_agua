const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function leerEntero(valor, porDefecto, min, max) {
  const n = Number(valor);
  return Number.isInteger(n) && n >= min && n <= max ? n : porDefecto;
}

const mesEnv = leerEntero(import.meta.env.VITE_PERIODO_MES, 11, 1, 12);
const anioEnv = leerEntero(import.meta.env.VITE_PERIODO_ANIO, 2026, 2000, 2100);

function construirPeriodo(mes, anio) {
  const mesAnterior = mes === 1 ? 12 : mes - 1;
  return {
    mes,
    anio,
    nombreMes: MESES[mes - 1],
    abrevMes: MESES_ABREV[mes - 1],
    etiqueta: `${MESES[mes - 1]} ${anio}`,
    nombreMesAnterior: MESES[mesAnterior - 1],
    clave: `${anio}-${String(mes).padStart(2, '0')}`
  };
}

// Período de lectura en curso. Se lee de la tabla `periodos_lectura` al iniciar sesión
// (ver features/periodo); las variables VITE_PERIODO_* solo sirven de respaldo si la tabla
// aún no existe. Es un objeto compartido que se actualiza una sola vez, antes de pintar la app.
export const PERIODO = construirPeriodo(mesEnv, anioEnv);

export function fijarPeriodo(mes, anio) {
  Object.assign(PERIODO, construirPeriodo(mes, anio));
}

export const BUCKET_FOTOS = 'fotos_medidores';

export const ESTADOS_MEDIDOR = [
  { valor: 'BUENO', etiqueta: 'Bueno' },
  { valor: 'DAÑADO', etiqueta: 'Dañado / Detenido' },
  { valor: 'SIN CAJA', etiqueta: 'Sin Caja / Expuesto' },
  { valor: 'BORROSO', etiqueta: 'Vidrio Sudado / Borroso' },
  { valor: 'INACCESIBLE', etiqueta: 'Puerta con llave / Inaccesible' }
];

// Campaña del regalo (ej. "2026-12"). Se define en VITE_CAMPANA_REGALO.
const campanaCruda = import.meta.env.VITE_CAMPANA_REGALO;
const claveCampana = /^\d{4}-(0[1-9]|1[0-2])$/.test(campanaCruda ?? '') ? campanaCruda : '2026-12';
const [anioCampana, mesCampana] = claveCampana.split('-').map(Number);

export const CAMPANA_REGALO = {
  clave: claveCampana,
  etiqueta: `Regalo de ${MESES[mesCampana - 1]} ${anioCampana}`
};
