import { supabase } from '../../shared/lib/supabase';
import { traerTodo } from '../../shared/lib/paginacion';

/** Facturas del período con lo pagado y el saldo (vista facturas_saldo). */
export function cargarFacturas({ mes, anio }) {
  return traerTodo((desde, hasta) =>
    supabase
      .from('facturas_saldo')
      .select('*')
      .eq('periodo_mes', mes)
      .eq('periodo_anio', anio)
      .order('numero_recibo')
      .range(desde, hasta)
  );
}

/** Crea las facturas que falten del período a partir de las lecturas. */
export async function generarFacturas({ mes, anio, fechaHasta, fechaCobro }) {
  const { data, error } = await supabase.rpc('generar_facturas', {
    p_mes: mes,
    p_anio: anio,
    p_fecha_hasta: fechaHasta,
    p_fecha_cobro: fechaCobro
  });
  if (error) throw error;
  return data;
}
