import { descargarCsv } from '../../shared/utils/csv';
import { CAMPANA_REGALO } from '../../shared/lib/config';
import { ordenarPorRuta } from '../reportes/exportCsv';

function fecha(iso) {
  return iso ? new Date(iso).toLocaleString('es-SV') : '';
}

/** Devuelve false si no había filas que exportar. */
export function exportarRegalosCsv(filas) {
  if (!filas || filas.length === 0) return false;

  const encabezados = [
    'Zona',
    'Caserio',
    'No. Servicio',
    'Beneficiario',
    'Medidor',
    'Cobrado',
    'Fecha de cobro',
    'Regalo entregado',
    'Fecha de entrega'
  ];

  const datos = ordenarPorRuta(filas).map((f) => [
    f.nombre_zona,
    f.nombre_caserio,
    f.numero_servicio,
    f.nombre_beneficiario,
    f.medidor_numero || '',
    f.cobrado ? 'Sí' : 'No',
    fecha(f.fecha_cobro),
    f.entregado ? 'Sí' : 'No',
    fecha(f.fecha_entrega)
  ]);

  descargarCsv(`Regalos_${CAMPANA_REGALO.clave}_${new Date().toISOString().slice(0, 10)}.csv`, encabezados, datos);
  return true;
}
