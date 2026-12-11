import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. Revisa tu archivo .env');
}

const TIMEOUT_MS = 45000;

// Con señal débil una petición puede quedarse colgada para siempre: se corta a los 45 s
// para que la cola de envío pueda reintentar en vez de bloquearse.
function fetchConTimeout(entrada, opciones = {}) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIMEOUT_MS);
  opciones.signal?.addEventListener('abort', () => controlador.abort(), { once: true });

  return fetch(entrada, { ...opciones, signal: controlador.signal }).finally(() => clearTimeout(temporizador));
}

// Solo se usa la clave anónima pública; la seguridad real la dan las políticas RLS
// y las funciones RPC definidas en supabase/migrations.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: { fetch: fetchConTimeout }
});
