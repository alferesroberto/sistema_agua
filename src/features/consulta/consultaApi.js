import { supabase } from '../../shared/lib/supabase';

const COLUMNAS_ACOMETIDA =
  'id, numero_servicio, medidor_numero, orden_ruta, lectura_base, activo, beneficiario_id, caserio_id';

const COLUMNAS_HISTORIAL =
  'id, periodo_mes, periodo_anio, lectura_anterior, lectura_actual, consumo_m3, estado_medidor_reportado, observaciones, fecha_lectura, corregida, motivo_correccion';

const VACIO = { data: [], error: null };

/** Quita caracteres con significado especial para los filtros de PostgREST / LIKE. */
function limpiarTermino(texto) {
  return texto.replace(/[%_,()*\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

// Une cada acometida con su beneficiario, caserío y zona (consultas separadas, sin relaciones anidadas).
async function enriquecer(acometidas, columnasBeneficiario = 'id, nombre_completo') {
  const beneficiarioIds = [...new Set(acometidas.map((a) => a.beneficiario_id).filter(Boolean))];
  const caserioIds = [...new Set(acometidas.map((a) => a.caserio_id).filter(Boolean))];

  const [benefRes, caserioRes] = await Promise.all([
    beneficiarioIds.length
      ? supabase.from('beneficiarios').select(columnasBeneficiario).in('id', beneficiarioIds)
      : VACIO,
    caserioIds.length ? supabase.from('caserios').select('id, nombre_caserio, zona_id').in('id', caserioIds) : VACIO
  ]);

  if (benefRes.error) throw benefRes.error;
  if (caserioRes.error) throw caserioRes.error;

  const zonaIds = [...new Set(caserioRes.data.map((c) => c.zona_id).filter(Boolean))];
  const zonasRes = zonaIds.length ? await supabase.from('zonas').select('id, nombre_zona').in('id', zonaIds) : VACIO;
  if (zonasRes.error) throw zonasRes.error;

  const benefPorId = new Map(benefRes.data.map((b) => [b.id, b]));
  const zonaPorId = new Map(zonasRes.data.map((z) => [z.id, z]));
  const caserioPorId = new Map(
    caserioRes.data.map((c) => [c.id, { ...c, zonas: zonaPorId.get(c.zona_id) ?? null }])
  );

  return acometidas.map((a) => ({
    ...a,
    beneficiarios: benefPorId.get(a.beneficiario_id) ?? null,
    caserios: caserioPorId.get(a.caserio_id) ?? null
  }));
}

export async function buscarAcometidas(textoBusqueda) {
  const termino = limpiarTermino(textoBusqueda);
  if (!termino) return [];

  let consulta = supabase.from('acometidas').select(COLUMNAS_ACOMETIDA).limit(12);

  if (/^\d+$/.test(termino)) {
    consulta = consulta.or(`numero_servicio.eq.${Number(termino)},medidor_numero.ilike.%${termino}%`);
  } else {
    const { data: beneficiarios, error } = await supabase
      .from('beneficiarios')
      .select('id')
      .ilike('nombre_completo', `%${termino}%`)
      .limit(15);

    if (error) throw error;
    if (beneficiarios.length === 0) return [];

    consulta = consulta.in('beneficiario_id', beneficiarios.map((b) => b.id));
  }

  const { data, error } = await consulta.order('numero_servicio', { ascending: true });
  if (error) throw error;

  return enriquecer(data);
}

/** Ficha completa: acometida + contacto + DUI enmascarado + últimas 6 lecturas. */
export async function cargarFicha(acometidaId) {
  const { data: acometida, error } = await supabase
    .from('acometidas')
    .select(COLUMNAS_ACOMETIDA)
    .eq('id', acometidaId)
    .single();
  if (error) throw error;

  const [[enriquecida], historialRes, duiRes] = await Promise.all([
    enriquecer([acometida], 'id, nombre_completo, telefono'),
    supabase
      .from('lecturas_mensuales')
      .select(COLUMNAS_HISTORIAL)
      .eq('acometida_id', acometidaId)
      .order('periodo_anio', { ascending: false })
      .order('periodo_mes', { ascending: false })
      .limit(6),
    // El DUI completo nunca llega al navegador: la base devuelve solo el último dígito.
    supabase.rpc('dui_enmascarado', { p_beneficiario_id: acometida.beneficiario_id })
  ]);

  if (historialRes.error) throw historialRes.error;
  if (duiRes.error) throw duiRes.error;

  return { acometida: enriquecida, historial: historialRes.data, duiEnmascarado: duiRes.data };
}

/** Corrige la lectura actual de un registro (error de digitación). Deja motivo y bitácora en la base. */
export async function corregirLectura({ lecturaId, nuevaLectura, motivo }) {
  const { error } = await supabase.rpc('corregir_lectura', {
    p_lectura_id: lecturaId,
    p_nueva_lectura: nuevaLectura,
    p_motivo: motivo
  });
  if (error) throw error;
}
