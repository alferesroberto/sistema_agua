import { supabase } from '../../shared/lib/supabase';
import { CAMPANA_REGALO } from '../../shared/lib/config';
import { traerTodo } from '../../shared/lib/paginacion';

const COLUMNAS =
  'id, acometida_id, cobrado, fecha_cobro, entregado, fecha_entrega, observaciones';

export function cargarControlRegalos() {
  return traerTodo((d, h) =>
    supabase
      .from('regalos_control')
      .select(COLUMNAS)
      .eq('campana', CAMPANA_REGALO.clave)
      .order('id')
      .range(d, h)
  );
}

export async function marcarCobroRegalo(acometidaId, cobrado) {
  const { error } = await supabase.rpc('marcar_cobro_regalo', {
    p_acometida_id: acometidaId,
    p_campana: CAMPANA_REGALO.clave,
    p_cobrado: cobrado
  });
  if (error) throw error;
}

export async function marcarEntregaRegalo(acometidaId, entregado, observaciones = null) {
  const { error } = await supabase.rpc('marcar_entrega_regalo', {
    p_acometida_id: acometidaId,
    p_campana: CAMPANA_REGALO.clave,
    p_entregado: entregado,
    p_observaciones: observaciones
  });
  if (error) throw error;
}
