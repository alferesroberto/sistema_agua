import { supabase } from '../../shared/lib/supabase';
import { traerTodo } from '../../shared/lib/paginacion';

const ok = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const cargarCuentas = async () => ok(await supabase.from('fin_cuentas').select('*').order('orden').order('id'));
export const cargarCategorias = async () => ok(await supabase.from('fin_categorias').select('*').eq('activa', true).order('orden'));

export function cargarMovimientos({ cuentaId, desde, hasta }) {
  return traerTodo((d, h) =>
    supabase
      .from('fin_movimientos')
      .select('*')
      .eq('cuenta_id', cuentaId)
      .gte('fecha', desde)
      .lte('fecha', hasta)
      .order('fecha')
      .order('id')
      .range(d, h)
  );
}

/** Saldo de la cuenta al comenzar el día indicado. */
export async function saldoCuenta(cuentaId, antesDe) {
  return Number(ok(await supabase.rpc('fin_saldo_cuenta', { p_cuenta: cuentaId, p_antes_de: antesDe })));
}

export async function guardarMovimiento(m) {
  return ok(
    await supabase.rpc('fin_guardar_movimiento', {
      p_id: m.id ?? null,
      p_cuenta_id: m.cuentaId,
      p_fecha: m.fecha,
      p_sentido: m.sentido,
      p_categoria_id: m.categoriaId,
      p_monto: m.monto,
      p_documento: m.documento || null,
      p_descripcion: m.descripcion,
      p_fecha_banco: m.fechaBanco || null,
      p_cobro_mes: m.cobroMes ?? null,
      p_cobro_anio: m.cobroAnio ?? null
    })
  );
}

export async function registrarTraslado(t) {
  return ok(
    await supabase.rpc('fin_registrar_traslado', {
      p_origen: t.origen,
      p_destino: t.destino,
      p_fecha: t.fecha,
      p_monto: t.monto,
      p_descripcion: t.descripcion,
      p_documento: t.documento || null,
      p_banco_origen: null,
      p_banco_destino: null
    })
  );
}

export async function anularMovimiento(id, motivo) {
  ok(await supabase.rpc('fin_anular_movimiento', { p_id: id, p_motivo: motivo }));
}

export async function marcarBanco(id, fecha) {
  ok(await supabase.rpc('fin_marcar_banco', { p_id: id, p_fecha: fecha }));
}

export const cargarConciliacion = async (cuentaId, anio, mes) =>
  ok(await supabase.rpc('fin_conciliacion', { p_cuenta: cuentaId, p_anio: anio, p_mes: mes }));

export async function guardarConciliacion({ cuentaId, anio, mes, saldoBanco, notas }) {
  ok(await supabase.rpc('fin_guardar_conciliacion', { p_cuenta: cuentaId, p_anio: anio, p_mes: mes, p_saldo_banco: saldoBanco, p_notas: notas || null }));
}

export const cargarInforme = async (desde, hasta) => ok(await supabase.rpc('fin_informe', { p_desde: desde, p_hasta: hasta }));
export const cargarCobrosPeriodos = async () => ok(await supabase.rpc('fin_cobros_periodos'));

export async function guardarCuenta(c) {
  const fila = {
    tipo: c.tipo,
    nombre: c.nombre,
    numero: c.numero || null,
    saldo_inicial: c.saldo_inicial,
    fecha_saldo_inicial: c.fecha_saldo_inicial,
    activa: c.activa
  };
  if (c.id) ok(await supabase.from('fin_cuentas').update(fila).eq('id', c.id).select('id'));
  else ok(await supabase.from('fin_cuentas').insert({ ...fila, orden: c.orden ?? 99 }).select('id'));
}

export const cargarDirectivas = async () =>
  ok(await supabase.from('periodos_directiva').select('*, miembros:miembros_directiva(*)').order('fecha_inicio', { ascending: false }));

export const guardarPeriodoDirectiva = async (p) =>
  ok(await supabase.from('periodos_directiva').insert({ organo: p.organo, fecha_inicio: p.fecha_inicio, fecha_fin: p.fecha_fin, acta: p.acta || null }).select('id'));
export const borrarPeriodoDirectiva = async (id) => ok(await supabase.from('periodos_directiva').delete().eq('id', id).select('id'));
export const guardarMiembro = async (m) =>
  ok(await supabase.from('miembros_directiva').insert({ periodo_id: m.periodo_id, cargo: m.cargo, nombre: m.nombre, rol_firma: m.rol_firma, orden: m.orden ?? 0 }).select('id'));
export const borrarMiembro = async (id) => ok(await supabase.from('miembros_directiva').delete().eq('id', id).select('id'));
