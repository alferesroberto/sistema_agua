import { supabase } from '../../shared/lib/supabase';

export async function cargarPeriodos() {
  const { data, error } = await supabase
    .from('periodos_lectura')
    .select('mes, anio, fecha_inicio, dias_lectura')
    .order('fecha_inicio', { ascending: false });
  if (error) throw error;
  return data;
}

/** Crea el período del mes si todavía no existe (regla en config_lecturas). Los errores no impiden abrir la app. */
export async function asegurarPeriodo() {
  const { error } = await supabase.rpc('asegurar_periodo');
  if (error) console.warn('asegurar_periodo:', error.message);
}

export async function cargarConfigLecturas() {
  const { data, error } = await supabase.from('config_lecturas').select('dia_inicio, dias_lectura').eq('id', 1).maybeSingle();
  if (error) throw error;
  return data;
}

export async function guardarConfigLecturas({ diaInicio, dias }) {
  const { error } = await supabase.rpc('configurar_lecturas', { p_dia_inicio: diaInicio, p_dias: dias });
  if (error) throw error;
}
