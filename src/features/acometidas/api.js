import { supabase } from '../../shared/lib/supabase';
import { PERIODO } from '../../shared/lib/config';
import { traerTodo } from '../../shared/lib/paginacion';
import { unirPadron } from './padron';

const COLUMNAS_LECTURA =
  'id, acometida_id, lectura_anterior, lectura_actual, consumo_m3, estado_medidor_reportado, requiere_atencion, observaciones';

export async function cargarPadron() {
  const [zonasRes, caseriosRes, beneficiarios, acometidas, lecturas] = await Promise.all([
    supabase.from('zonas').select('id, nombre_zona').order('id'),
    supabase.from('caserios').select('id, nombre_caserio, zona_id'),
    // Solo lo necesario para mostrar la lista: el DUI y el teléfono no se descargan aquí.
    traerTodo((d, h) => supabase.from('beneficiarios').select('id, nombre_completo').order('id').range(d, h)),
    traerTodo((d, h) => supabase.from('acometidas').select('*').order('id').range(d, h)),
    traerTodo((d, h) =>
      supabase
        .from('lecturas_mensuales')
        .select(COLUMNAS_LECTURA)
        .eq('periodo_mes', PERIODO.mes)
        .eq('periodo_anio', PERIODO.anio)
        .order('id')
        .range(d, h)
    )
  ]);

  if (zonasRes.error) throw zonasRes.error;
  if (caseriosRes.error) throw caseriosRes.error;

  const zonas = zonasRes.data;
  const caserios = caseriosRes.data;

  return {
    zonas,
    caserios,
    acometidas: unirPadron({ zonas, caserios, beneficiarios, acometidas, lecturas })
  };
}

export async function cambiarEstadoAcometida(acometidaId, activo) {
  const { error } = await supabase.rpc('cambiar_estado_acometida', {
    p_acometida_id: acometidaId,
    p_activo: activo
  });
  if (error) throw error;
}

export async function reubicarEnRuta(acometidaId, despuesDeId) {
  const { error } = await supabase.rpc('reubicar_en_ruta', {
    p_acometida_id: acometidaId,
    p_despues_de_id: despuesDeId
  });
  if (error) throw error;
}

export async function crearAcometida(datos) {
  const { data, error } = await supabase.rpc('crear_acometida', {
    p_nombre: datos.nombre,
    p_dui: datos.dui || null,
    p_caserio_id: datos.caserioId,
    p_medidor: datos.medidor || null,
    p_lectura_base: datos.lecturaBase,
    p_orden_ruta: datos.ordenRuta,
    p_latitud: datos.latitud,
    p_longitud: datos.longitud
  });
  if (error) throw error;
  return data; // { acometida_id, numero_servicio }
}
