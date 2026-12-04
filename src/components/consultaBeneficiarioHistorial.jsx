import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabaseClient';

const MESES_NOMBRE = {
  1: 'Ene', 2: 'Feb', 3: 'Mar', 4: 'Abr', 5: 'May', 6: 'Jun',
  7: 'Jul', 8: 'Ago', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dic'
};

function formatearPeriodo(mes, anio) {
  return `${MESES_NOMBRE[mes] || mes} ${anio}`;
}

function analizarConsumo(lecturasOrdenadasDesc) {
  if (!lecturasOrdenadasDesc || lecturasOrdenadasDesc.length === 0) {
    return {
      estado: 'SIN_DATOS',
      titulo: 'Sin historial de lecturas',
      detalle: 'Esta acometida aún no tiene lecturas mensuales registradas.',
      color: 'bg-slate-100 text-slate-700 border-slate-300',
      promedioAnterior: 0,
      ultimoConsumo: null,
      variacionPorcentaje: 0
    };
  }

  const ultima = lecturasOrdenadasDesc[0];
  const ultimoConsumo = Number(ultima.consumo_m3 ?? 0);

  // Tomamos hasta los 5 meses anteriores a la última lectura para calcular su línea base
  const anteriores = lecturasOrdenadasDesc
    .slice(1, 6)
    .map((l) => Number(l.consumo_m3))
    .filter((c) => Number.isFinite(c) && c >= 0);

  // Si aún no tiene 5 meses anteriores, usamos los que tenga disponibles
  const baseCalculo = anteriores.length > 0
    ? anteriores
    : [ultimoConsumo].filter((c) => Number.isFinite(c) && c >= 0);

  const suma = baseCalculo.reduce((acc, val) => acc + val, 0);
  const promedioAnterior = baseCalculo.length > 0 ? suma / baseCalculo.length : 0;

  // 1. Verificar lectura negativa (error de digitación, cruce o cambio de medidor)
  if (ultimoConsumo < 0) {
    return {
      estado: 'NEGATIVO',
      titulo: 'Anomalía crítica: Consumo negativo',
      detalle: `La lectura actual (${ultima.lectura_actual}) es menor que la anterior (${ultima.lectura_anterior}). Revisar cruce o cambio de medidor.`,
      color: 'bg-red-50 text-red-800 border-red-300',
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje: -100
    };
  }

  // Si solo tiene 1 mes registrado en total
  if (anteriores.length === 0) {
    return {
      estado: 'INICIAL',
      titulo: 'Primer registro disponible',
      detalle: `Consumo inicial de ${ultimoConsumo} m³. Se requieren más meses para comparar tendencia.`,
      color: 'bg-blue-50 text-blue-800 border-blue-300',
      promedioAnterior: ultimoConsumo,
      ultimoConsumo,
      variacionPorcentaje: 0
    };
  }

  const diferencia = ultimoConsumo - promedioAnterior;
  const variacionPorcentaje = promedioAnterior > 0
    ? Math.round((diferencia / promedioAnterior) * 100)
    : ultimoConsumo > 0 ? 100 : 0;

  // 2. Consumo muy por encima del promedio (> +50% y al menos +5 m3 de diferencia real)
  if (variacionPorcentaje >= 50 && diferencia >= 5) {
    return {
      estado: 'ALTO',
      titulo: 'Consumo elevado respecto a su promedio',
      detalle: `Consumió ${ultimoConsumo} m³ frente a un promedio de ${promedioAnterior.toFixed(1)} m³ (+${variacionPorcentaje}%). Posible fuga interna o lectura mal tomada.`,
      color: 'bg-amber-50 text-amber-900 border-amber-300',
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje
    };
  }

  // 3. Consumo muy por debajo del promedio (< -50% cuando su promedio habitual es >= 5 m3)
  if (variacionPorcentaje <= -50 && promedioAnterior >= 5) {
    return {
      estado: 'BAJO',
      titulo: 'Consumo inusualmente bajo',
      detalle: `Consumió ${ultimoConsumo} m³ frente a un promedio habitual de ${promedioAnterior.toFixed(1)} m³ (${variacionPorcentaje}%). Verificar medidor detenido o vivienda deshabitada.`,
      color: 'bg-indigo-50 text-indigo-900 border-indigo-300',
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje
    };
  }

  // 4. Dentro del rango normal
  return {
    estado: 'NORMAL',
    titulo: 'Consumo dentro de su promedio habitual',
    detalle: `El último consumo (${ultimoConsumo} m³) se mantiene acorde a su promedio histórico de ${promedioAnterior.toFixed(1)} m³.`,
    color: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    promedioAnterior,
    ultimoConsumo,
    variacionPorcentaje
  };
}

export default function ConsultaBeneficiarioHistorial({ acometidaIdInicial = null }) {
  const [busqueda, setBusqueda] = useState('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState([]);
  const [buscando, setBuscando] = useState(false);

  const [acometidaSeleccionada, setAcometidaSeleccionada] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Si se recibe un acometidaIdInicial (por ejemplo al abrir desde lista de ruta o QR)
  useEffect(() => {
    if (acometidaIdInicial) {
      cargarDetalleAcometida(acometidaIdInicial);
    }
  }, [acometidaIdInicial]);

  // Búsqueda con debounce en acometidas y beneficiarios
  useEffect(() => {
    const termino = busqueda.trim();
    if (!termino) {
      setResultadosBusqueda([]);
      return;
    }

    const timer = setTimeout(async () => {
      setBuscando(true);
      setErrorMsg('');
      try {
        const esNumero = /^\d+$/.test(termino);

        let query = supabase
          .from('acometidas')
          .select(`
            id,
            numero_servicio,
            orden_ruta,
            medidor_numero,
            lectura_base,
            activo,
            beneficiarios (
              id,
              nombre_completo,
              dui,
              telefono
            ),
            caserios (
              id,
              nombre_caserio,
              zonas (
                id,
                nombre_zona
              )
            )
          `)
          .limit(12);

        if (esNumero) {
          query = query.or(`numero_servicio.eq.${Number(termino)},medidor_numero.ilike.%${termino}%`);
        } else {
          // Buscar primero beneficiarios que coincidan por nombre
          const { data: benefData, error: benefErr } = await supabase
            .from('beneficiarios')
            .select('id')
            .ilike('nombre_completo', `%${termino}%`)
            .limit(15);

          if (benefErr) throw benefErr;
          const idsBenef = (benefData || []).map((b) => b.id);

          if (idsBenef.length === 0) {
            setResultadosBusqueda([]);
            setBuscando(false);
            return;
          }

          query = query.in('beneficiario_id', idsBenef);
        }

        const { data, error } = await query.order('numero_servicio', { ascending: true });
        if (error) throw error;
        setResultadosBusqueda(data || []);
      } catch (err) {
        console.error('Error buscando beneficiario:', err);
        setErrorMsg('No se pudo completar la búsqueda. Verifica tu conexión.');
      } finally {
        setBuscando(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [busqueda]);

  async function cargarDetalleAcometida(acometidaId) {
    setCargandoDetalle(true);
    setErrorMsg('');
    try {
      // 1. Obtener datos completos de la acometida y beneficiario
      const { data: acom, error: acomError } = await supabase
        .from('acometidas')
        .select(`
          id,
          numero_servicio,
          orden_ruta,
          medidor_numero,
          lectura_base,
          activo,
          fecha_instalacion,
          beneficiarios (
            id,
            nombre_completo,
            dui,
            telefono,
            direccion
          ),
          caserios (
            id,
            nombre_caserio,
            zonas (
              id,
              nombre_zona
            )
          )
        `)
        .eq('id', acometidaId)
        .single();

      if (acomError) throw acomError;

      // 2. Obtener últimas 6 lecturas (mes actual + mínimo 5 meses anteriores)
      const { data: lecturas, error: lectError } = await supabase
        .from('lecturas_mensuales')
        .select(`
          id,
          periodo_mes,
          periodo_anio,
          lectura_anterior,
          lectura_actual,
          consumo_m3,
          estado_medidor_reportado,
          observaciones,
          fecha_lectura
        `)
        .eq('acometida_id', acometidaId)
        .order('periodo_anio', { ascending: false })
        .order('periodo_mes', { ascending: false })
        .limit(6);

      if (lectError) throw lectError;

      setAcometidaSeleccionada(acom);
      setHistorial(lecturas || []);
      setResultadosBusqueda([]);
    } catch (err) {
      console.error('Error cargando historial:', err);
      setErrorMsg('Error al cargar el historial de lecturas del beneficiario.');
    } finally {
      setCargandoDetalle(false);
    }
  }

  const diagnostico = useMemo(() => analizarConsumo(historial), [historial]);

  // Orden cronológico (de más antiguo a más reciente) para dibujar las barras
  const historialCronologico = useMemo(() => [...historial].reverse(), [historial]);
  const maxConsumoGrafico = useMemo(() => {
    const vals = historialCronologico.map((h) => Math.max(0, Number(h.consumo_m3 || 0)));
    return Math.max(...vals, 10);
  }, [historialCronologico]);

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      {/* Encabezado y Buscador */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <h2 className="text-lg font-bold text-slate-800 mb-1">
          Consulta de Beneficiario e Historial de Consumo
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          Busca por número de servicio, medidor o nombre completo para analizar sus últimos meses.
        </p>

        <div className="relative">
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Ej. 396, 20932 o Claudia Alejandrina Estrada..."
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
          {buscando && (
            <span className="absolute right-3 top-2.5 text-xs text-slate-400">
              Buscando...
            </span>
          )}

          {/* Lista desplegable de resultados */}
          {resultadosBusqueda.length > 0 && (
            <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto divide-y divide-slate-100">
              {resultadosBusqueda.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => cargarDetalleAcometida(item.id)}
                  className="w-full text-left px-4 py-3 hover:bg-blue-50 transition flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-800">
                      #{item.numero_servicio} — {item.beneficiarios?.nombre_completo || 'Sin nombre'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.caserios?.zonas?.nombre_zona || 'Sin zona'} ·{' '}
                      {item.caserios?.nombre_caserio || 'Sin caserío'} · Medidor:{' '}
                      <span className="font-mono">{item.medidor_numero || 'S/N'}</span>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-blue-600 shrink-0">
                    Ver historial →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="mt-3 text-xs text-red-600 font-medium">{errorMsg}</p>
        )}
      </div>

      {/* Estado de carga */}
      {cargandoDetalle && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Cargando ficha del beneficiario e historial de los últimos meses...
        </div>
      )}

      {/* Ficha del Beneficiario + Diagnóstico + Historial */}
      {!cargandoDetalle && acometidaSeleccionada && (
        <div className="space-y-5">
          {/* Tarjeta de datos generales */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                    Servicio #{acometidaSeleccionada.numero_servicio}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      acometidaSeleccionada.activo
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {acometidaSeleccionada.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-2">
                  {acometidaSeleccionada.beneficiarios?.nombre_completo}
                </h3>
                <p className="text-sm text-slate-600">
                  {acometidaSeleccionada.caserios?.zonas?.nombre_zona || 'Sin zona'} ·{' '}
                  {acometidaSeleccionada.caserios?.nombre_caserio || 'Sin caserío'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="block text-slate-400">Medidor</span>
                  <span className="font-mono font-bold text-slate-800">
                    {acometidaSeleccionada.medidor_numero || 'S/N'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">Orden Ruta</span>
                  <span className="font-bold text-slate-800">
                    {acometidaSeleccionada.orden_ruta ?? '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">Lectura Base</span>
                  <span className="font-mono font-bold text-slate-800">
                    {acometidaSeleccionada.lectura_base ?? 0}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">Teléfono</span>
                  <span className="font-medium text-slate-700">
                    {acometidaSeleccionada.beneficiarios?.telefono || 'No registrado'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-400">DUI</span>
                  <span className="font-medium text-slate-700">
                    {acometidaSeleccionada.beneficiarios?.dui || 'No registrado'}
                  </span>
                </div>
              </div>
            </div>

            {/* Banner de Diagnóstico de Consumo */}
            <div className={`mt-4 p-4 rounded-lg border ${diagnostico.color}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm">{diagnostico.titulo}</h4>
                  <p className="text-xs mt-1 opacity-90">{diagnostico.detalle}</p>
                </div>
                <div className="flex gap-4 text-right">
                  <div>
                    <span className="block text-[11px] uppercase tracking-wide opacity-75">
                      Promedio (5 meses ant.)
                    </span>
                    <span className="text-lg font-extrabold">
                      {diagnostico.promedioAnterior.toFixed(1)} m³
                    </span>
                  </div>
                  {diagnostico.ultimoConsumo !== null && (
                    <div>
                      <span className="block text-[11px] uppercase tracking-wide opacity-75">
                        Último Consumo
                      </span>
                      <span className="text-lg font-extrabold">
                        {diagnostico.ultimoConsumo} m³
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Gráfico comparativo de los últimos meses */}
          {historialCronologico.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold text-sm text-slate-800">
                  Comportamiento de Consumo (Últimos {historialCronologico.length} meses)
                </h4>
                <span className="text-xs text-slate-500">
                  Línea base promedio: <strong>{diagnostico.promedioAnterior.toFixed(1)} m³</strong>
                </span>
              </div>

              <div className="grid grid-cols-6 gap-3 items-end h-40 pt-6 px-2 border-b border-slate-200">
                {historialCronologico.map((item, idx) => {
                  const consumo = Number(item.consumo_m3 ?? 0);
                  const esUltimo = idx === historialCronologico.length - 1;
                  const alturaPct = consumo <= 0
                    ? 8
                    : Math.max(12, Math.round((consumo / maxConsumoGrafico) * 100));

                  let barColor = 'bg-blue-500';
                  if (consumo < 0) barColor = 'bg-red-500';
                  else if (esUltimo && diagnostico.estado === 'ALTO') barColor = 'bg-amber-500';
                  else if (esUltimo && diagnostico.estado === 'BAJO') barColor = 'bg-indigo-500';
                  else if (esUltimo) barColor = 'bg-emerald-500';

                  return (
                    <div key={item.id} className="flex flex-col items-center h-full justify-end">
                      <span className="text-xs font-bold text-slate-700 mb-1">
                        {consumo} m³
                      </span>
                      <div
                        style={{ height: `${alturaPct}%` }}
                        className={`w-full max-w-[44px] rounded-t-md transition-all ${barColor}`}
                        title={`${formatearPeriodo(item.periodo_mes, item.periodo_anio)}: ${consumo} m³`}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-6 gap-3 pt-2 px-2 text-center">
                {historialCronologico.map((item) => (
                  <div key={`lbl-${item.id}`} className="text-xs font-medium text-slate-600">
                    {formatearPeriodo(item.periodo_mes, item.periodo_anio)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabla detallada del historial */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-bold text-sm text-slate-800">
                Detalle de Lecturas Mensuales
              </h4>
              {historial.length < 5 && (
                <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  Historial parcial ({historial.length} {historial.length === 1 ? 'mes' : 'meses'} en BD)
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Período</th>
                    <th className="px-4 py-3 text-right">Lect. Anterior</th>
                    <th className="px-4 py-3 text-right">Lect. Actual</th>
                    <th className="px-4 py-3 text-right">Consumo</th>
                    <th className="px-4 py-3">Estado Medidor</th>
                    <th className="px-4 py-3">Observaciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historial.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                        No hay lecturas registradas para esta acometida.
                      </td>
                    </tr>
                  ) : (
                    historial.map((row, idx) => {
                      const cons = Number(row.consumo_m3 ?? 0);
                      return (
                        <tr key={row.id} className={idx === 0 ? 'bg-blue-50/40 font-medium' : ''}>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {formatearPeriodo(row.periodo_mes, row.periodo_anio)}
                            {idx === 0 && (
                              <span className="ml-2 text-[10px] uppercase bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">
                                Último
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{row.lectura_anterior}</td>
                          <td className="px-4 py-3 text-right font-mono">{row.lectura_actual}</td>
                          <td
                            className={`px-4 py-3 text-right font-bold ${
                              cons < 0 ? 'text-red-600' : 'text-slate-800'
                            }`}
                          >
                            {cons} m³
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {row.estado_medidor_reportado || 'BUENO'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {row.observaciones || '—'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}