const TAMANO_PAGINA = 1000; // límite por defecto de Supabase por consulta

/**
 * Supabase corta cada consulta en 1000 filas sin avisar. Esta función pide por páginas
 * hasta traer todo. `construir` recibe (desde, hasta) y devuelve la consulta con .range() aplicado.
 */
export async function traerTodo(construir) {
  const filas = [];
  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    const { data, error } = await construir(desde, desde + TAMANO_PAGINA - 1);
    if (error) throw error;
    filas.push(...data);
    if (data.length < TAMANO_PAGINA) return filas;
  }
}
