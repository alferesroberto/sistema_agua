import { supabase } from '../../shared/lib/supabase';

export async function cargarPeriodos() {
  const { data, error } = await supabase
    .from('periodos_lectura')
    .select('mes, anio, fecha_inicio, dias_lectura')
    .order('fecha_inicio', { ascending: false });
  if (error) throw error;
  return data;
}
