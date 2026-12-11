import { supabase } from '../../shared/lib/supabase';
import { BUCKET_FOTOS } from '../../shared/lib/config';

/** Sube una foto con una ruta fija. Si ya estaba subida (reintento), se da por buena. */
export async function subirFoto(blob, ruta) {
  const { error } = await supabase.storage
    .from(BUCKET_FOTOS)
    .upload(ruta, blob, { contentType: 'image/jpeg', upsert: false });

  const yaExiste = error && (String(error.statusCode ?? error.status) === '409' || /already exists|duplicate/i.test(error.message ?? ''));
  if (error && !yaExiste) throw error;
  return ruta; // se guarda la ruta, no una URL pública
}

/** Registra la lectura con la función RPC (inserta la lectura y actualiza la acometida en una transacción). */
export async function enviarLectura({ acometidaId, periodo, lecturaActual, estadoMedidor, requiereAtencion, observaciones, ruta1, ruta2, gps, tomadaEn }) {
  const { error } = await supabase.rpc('registrar_lectura', {
    p_acometida_id: acometidaId,
    p_mes: periodo.mes,
    p_anio: periodo.anio,
    p_lectura_actual: lecturaActual,
    p_estado_medidor: estadoMedidor,
    p_requiere_atencion: requiereAtencion,
    p_observaciones: (observaciones ?? '').trim() || null,
    p_foto_1: ruta1,
    p_foto_2: ruta2,
    p_latitud: gps?.lat ?? null,
    p_longitud: gps?.lng ?? null,
    p_precision_gps: gps?.precision ?? null,
    p_tomada_en: tomadaEn ? new Date(tomadaEn).toISOString() : null
  });

  if (error) throw error;
}

/** URL temporal (5 min por defecto) para ver una foto del bucket privado. */
export async function urlFirmadaFoto(ruta, segundos = 300) {
  const { data, error } = await supabase.storage.from(BUCKET_FOTOS).createSignedUrl(ruta, segundos);
  if (error) throw error;
  return data.signedUrl;
}
