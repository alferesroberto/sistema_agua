import { supabase } from '../../shared/lib/supabase';
import { PERIODO, BUCKET_FOTOS } from '../../shared/lib/config';

const VIGENCIA_SEGUNDOS = 3600;

/**
 * Fotos del período para los casos que requieren atención.
 * Devuelve un Map: acometida_id -> [url firmada, ...]. El bucket es privado,
 * así que cada foto se pide con una URL temporal (1 hora).
 */
export async function cargarFotosCasos(acometidaIds) {
  const mapa = new Map();
  if (!acometidaIds.length) return mapa;

  const { data, error } = await supabase
    .from('lecturas_mensuales')
    .select('acometida_id, foto_1_url, foto_2_url')
    .eq('periodo_mes', PERIODO.mes)
    .eq('periodo_anio', PERIODO.anio)
    .in('acometida_id', acometidaIds);
  if (error) throw error;

  const rutas = [];
  for (const fila of data ?? []) {
    for (const ruta of [fila.foto_1_url, fila.foto_2_url]) {
      if (ruta) rutas.push({ acometidaId: fila.acometida_id, ruta });
    }
  }
  if (!rutas.length) return mapa;

  const { data: firmadas, error: errorFirma } = await supabase.storage
    .from(BUCKET_FOTOS)
    .createSignedUrls(
      rutas.map((r) => r.ruta),
      VIGENCIA_SEGUNDOS
    );
  if (errorFirma) throw errorFirma;

  firmadas.forEach((f, i) => {
    if (f.error || !f.signedUrl) return;
    const { acometidaId } = rutas[i];
    mapa.set(acometidaId, [...(mapa.get(acometidaId) ?? []), f.signedUrl]);
  });
  return mapa;
}
