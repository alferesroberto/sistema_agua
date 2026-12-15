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

/** Pagos registrados de las facturas del período (con el recibo al que pertenecen). */
export function cargarPagos({ mes, anio }) {
  return traerTodo((desde, hasta) =>
    supabase
      .from('pagos')
      .select('id, monto, fecha, nota, factura:facturas!inner(acometida_id, numero_recibo, periodo_mes, periodo_anio)')
      .eq('factura.periodo_mes', mes)
      .eq('factura.periodo_anio', anio)
      .order('fecha')
      .range(desde, hasta)
  );
}

/** Mora por acometida (meses seguidos con saldo) y el mes de corte configurado. */
export async function cargarMora() {
  const [mora, config] = await Promise.all([
    traerTodo((desde, hasta) => supabase.from('mora_acometidas').select('*').range(desde, hasta)),
    supabase.from('config_facturacion').select('meses_corte').eq('id', 1).maybeSingle()
  ]);
  if (config.error) throw config.error;
  return { filas: mora, mesesCorte: config.data?.meses_corte ?? 4 };
}

export async function registrarPago({ facturaId, monto, nota }) {
  const { error } = await supabase.rpc('registrar_pago', { p_factura_id: facturaId, p_monto: monto, p_nota: nota || null });
  if (error) throw error;
}

/** La persona avisó que no pagará: se omite la multa de la factura siguiente (la deuda sigue). */
export async function otorgarProrroga({ facturaId, motivo }) {
  const { error } = await supabase.rpc('otorgar_prorroga', { p_factura_id: facturaId, p_motivo: motivo || null });
  if (error) throw error;
}
