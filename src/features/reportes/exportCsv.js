import { descargarCsv } from '../../shared/utils/csv';
import { PERIODO } from '../../shared/lib/config';

const MAX = Number.MAX_SAFE_INTEGER;

function numeroOMax(valor, esValido = Number.isFinite) {
  const n = Number(valor);
  return esValido(n) ? n : MAX;
}

export function ordenarPorRuta(items = []) {
  return [...items].sort((a, b) => {
    // 1. Agrupa por zona y luego por caserío
    const zonaA = String(a?.nombre_zona ?? '');
    const zonaB = String(b?.nombre_zona ?? '');
    if (zonaA !== zonaB) return zonaA.localeCompare(zonaB, 'es', { numeric: true });

    const caserioA = String(a?.nombre_caserio ?? '');
    const caserioB = String(b?.nombre_caserio ?? '');
    if (caserioA !== caserioB) return caserioA.localeCompare(caserioB, 'es', { numeric: true });

    // 2. Orden principal por orden_ruta (los que no tienen, al final)
    const rutaA = numeroOMax(a?.orden_ruta, (n) => Number.isFinite(n) && n > 0);
    const rutaB = numeroOMax(b?.orden_ruta, (n) => Number.isFinite(n) && n > 0);
    if (rutaA !== rutaB) return rutaA - rutaB;

    // 3. Respaldo por número de servicio y, por último, por nombre
    const servA = numeroOMax(a?.numero_servicio);
    const servB = numeroOMax(b?.numero_servicio);
    if (servA !== servB) return servA - servB;

    return String(a?.nombre_beneficiario ?? '').localeCompare(String(b?.nombre_beneficiario ?? ''), 'es');
  });
}

/** Devuelve false si no había nada que exportar. */
export function exportarLecturasCsv(acometidas) {
  const realizadas = ordenarPorRuta(acometidas.filter((a) => Boolean(a.lectura_periodo)));
  if (realizadas.length === 0) return false;

  const encabezados = [
    'Orden Ruta',
    'ID Acometida',
    'No. Servicio',
    'Nombre Completo del Beneficiario',
    'Zona',
    'Nombre del Caserio',
    'Medidor',
    `Lectura Anterior (${PERIODO.nombreMesAnterior})`,
    `Lectura Actual (${PERIODO.nombreMes})`,
    'Consumo m3',
    'Estado Medidor',
    'Observaciones'
  ];

  const filas = realizadas.map((a) => [
    a.orden_ruta ?? '',
    a.id,
    a.numero_servicio,
    a.nombre_beneficiario,
    a.nombre_zona,
    a.nombre_caserio,
    a.medidor_numero || '',
    a.lectura_periodo.lectura_anterior,
    a.lectura_periodo.lectura_actual,
    a.lectura_periodo.consumo_m3,
    a.lectura_periodo.estado_medidor_reportado || 'BUENO',
    a.lectura_periodo.observaciones || ''
  ]);

  descargarCsv(`Lecturas_${PERIODO.nombreMes}_${PERIODO.anio}_${new Date().toISOString().slice(0, 10)}.csv`, encabezados, filas);
  return true;
}

/** Devuelve false si no había nada que exportar. */
export function exportarReporteAtencionCsv(casosAtencion) {
  if (!casosAtencion || casosAtencion.length === 0) return false;

  const encabezados = [
    'Orden Ruta',
    'No. Servicio',
    'Beneficiario',
    'Zona',
    'Caserio',
    'Medidor',
    'Estado Reportado',
    'Lectura Ingresada',
    'Detalle / Situacion'
  ];

  const filas = ordenarPorRuta(casosAtencion).map((a) => [
    a.orden_ruta ?? '',
    a.numero_servicio,
    a.nombre_beneficiario,
    a.nombre_zona,
    a.nombre_caserio,
    a.medidor_numero || '',
    a.lectura_periodo.estado_medidor_reportado,
    a.lectura_periodo.lectura_actual,
    a.lectura_periodo.observaciones || 'Marcado para revisión'
  ]);

  descargarCsv(`Reporte_Atencion_Medidores_${PERIODO.nombreMes}${PERIODO.anio}.csv`, encabezados, filas);
  return true;
}
