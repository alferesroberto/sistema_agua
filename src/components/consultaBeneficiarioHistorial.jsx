import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabase';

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
      tono: 'sin-datos',
      titulo: 'Sin historial de lecturas',
      detalle: 'Esta acometida aún no tiene lecturas mensuales registradas.',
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
      tono: 'negativo',
      titulo: 'Anomalía crítica: Consumo negativo',
      detalle: `La lectura actual (${ultima.lectura_actual}) es menor que la anterior (${ultima.lectura_anterior}). Revisar cruce o cambio de medidor.`,
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje: -100
    };
  }

  // Si solo tiene 1 mes registrado en total
  if (anteriores.length === 0) {
    return {
      estado: 'INICIAL',
      tono: 'inicial',
      titulo: 'Primer registro disponible',
      detalle: `Consumo inicial de ${ultimoConsumo} m³. Se requieren más meses para comparar tendencia.`,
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
      tono: 'alto',
      titulo: 'Consumo elevado respecto a su promedio',
      detalle: `Consumió ${ultimoConsumo} m³ frente a un promedio de ${promedioAnterior.toFixed(1)} m³ (+${variacionPorcentaje}%). Posible fuga interna o lectura mal tomada.`,
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje
    };
  }

  // 3. Consumo muy por debajo del promedio (< -50% cuando su promedio habitual es >= 5 m3)
  if (variacionPorcentaje <= -50 && promedioAnterior >= 5) {
    return {
      estado: 'BAJO',
      tono: 'bajo',
      titulo: 'Consumo inusualmente bajo',
      detalle: `Consumió ${ultimoConsumo} m³ frente a un promedio habitual de ${promedioAnterior.toFixed(1)} m³ (${variacionPorcentaje}%). Verificar medidor detenido o vivienda deshabitada.`,
      promedioAnterior,
      ultimoConsumo,
      variacionPorcentaje
    };
  }

  // 4. Dentro del rango normal
  return {
    estado: 'NORMAL',
    tono: 'normal',
    titulo: 'Consumo dentro de su promedio habitual',
    detalle: `El último consumo (${ultimoConsumo} m³) se mantiene acorde a su promedio histórico de ${promedioAnterior.toFixed(1)} m³.`,
    promedioAnterior,
    ultimoConsumo,
    variacionPorcentaje
  };
}

// Une cada acometida con su beneficiario, caserío y zona consultando las tablas por separado,
// igual que el resto del proyecto (evita depender de relaciones anidadas de PostgREST).
async function cargarRelaciones(acometidas) {
  const beneficiarioIds = [...new Set(acometidas.map((a) => a.beneficiario_id).filter(Boolean))];
  const caserioIds = [...new Set(acometidas.map((a) => a.caserio_id).filter(Boolean))];

  const [benefRes, caserioRes] = await Promise.all([
    beneficiarioIds.length
      ? supabase.from('beneficiarios').select('*').in('id', beneficiarioIds)
      : Promise.resolve({ data: [], error: null }),
    caserioIds.length
      ? supabase.from('caserios').select('*').in('id', caserioIds)
      : Promise.resolve({ data: [], error: null })
  ]);

  if (benefRes.error) throw benefRes.error;
  if (caserioRes.error) throw caserioRes.error;

  const zonaIds = [...new Set((caserioRes.data || []).map((c) => c.zona_id).filter(Boolean))];
  const zonasRes = zonaIds.length
    ? await supabase.from('zonas').select('*').in('id', zonaIds)
    : { data: [], error: null };

  if (zonasRes.error) throw zonasRes.error;

  const benefMap = new Map((benefRes.data || []).map((b) => [b.id, b]));
  const zonaMap = new Map((zonasRes.data || []).map((z) => [z.id, z]));
  const caserioMap = new Map(
    (caserioRes.data || []).map((c) => [c.id, { ...c, zonas: zonaMap.get(c.zona_id) || null }])
  );

  return acometidas.map((a) => ({
    ...a,
    beneficiarios: benefMap.get(a.beneficiario_id) || null,
    caserios: caserioMap.get(a.caserio_id) || null
  }));
}

export default function ConsultaBeneficiarioHistorial({ acometidaIdInicial = null }) {
  const [busqueda, setBusqueda] = useState('');
  const [resultadosBusqueda, setResultadosBusqueda] = useState([]);
  const [buscando, setBuscando] = useState(false);

  const [acometidaSeleccionada, setAcometidaSeleccionada] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function cargarDetalleAcometida(acometidaId) {
    setCargandoDetalle(true);
    setErrorMsg('');
    try {
      // 1. Obtener datos completos de la acometida
      const { data: acom, error: acomError } = await supabase
        .from('acometidas')
        .select('*')
        .eq('id', acometidaId)
        .single();

      if (acomError) throw acomError;

      const [acomEnriquecida] = await cargarRelaciones([acom]);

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

      setAcometidaSeleccionada(acomEnriquecida);
      setHistorial(lecturas || []);
      setResultadosBusqueda([]);
    } catch (err) {
      console.error('Error cargando historial:', err);
      setErrorMsg('Error al cargar el historial de lecturas del beneficiario.');
    } finally {
      setCargandoDetalle(false);
    }
  }

  // Si se recibe un acometidaIdInicial (por ejemplo al abrir desde lista de ruta o QR)
  useEffect(() => {
    if (acometidaIdInicial) {
      cargarDetalleAcometida(acometidaIdInicial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acometidaIdInicial]);

  // Búsqueda con debounce en acometidas y beneficiarios
  useEffect(() => {
    const termino = busqueda.trim();
    if (!termino) {
      setResultadosBusqueda([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setBuscando(true);
      setErrorMsg('');
      try {
        const esNumero = /^\d+$/.test(termino);

        let query = supabase
          .from('acometidas')
          .select('*')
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
        const resultados = await cargarRelaciones(data || []);
        setResultadosBusqueda(resultados);
      } catch (err) {
        console.error('Error buscando beneficiario:', err);
        setErrorMsg('No se pudo completar la búsqueda. Verifica tu conexión.');
      } finally {
        setBuscando(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [busqueda]);

  const diagnostico = useMemo(() => analizarConsumo(historial), [historial]);

  // Orden cronológico (de más antiguo a más reciente) para dibujar las barras
  const historialCronologico = useMemo(() => [...historial].reverse(), [historial]);
  const maxConsumoGrafico = useMemo(() => {
    const vals = historialCronologico.map((h) => Math.max(0, Number(h.consumo_m3 || 0)));
    return Math.max(...vals, 10);
  }, [historialCronologico]);

  return (
    <div className="consulta-vista">
      {/* Encabezado y Buscador */}
      <section className="consulta-buscador">
        <h2>Consulta de Beneficiario e Historial de Consumo</h2>
        <p className="consulta-buscador-ayuda">
          Busca por número de servicio, medidor o nombre completo para analizar sus últimos meses.
        </p>

        <div className="consulta-campo">
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Ej. 396, 20932 o Claudia Alejandrina Estrada..."
            aria-label="Buscar beneficiario"
          />
          {buscando && <span className="consulta-buscando">Buscando...</span>}

          {resultadosBusqueda.length > 0 && (
            <div className="consulta-resultados">
              {resultadosBusqueda.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => cargarDetalleAcometida(item.id)}
                  className="consulta-resultado"
                >
                  <span className="consulta-resultado-info">
                    <span className="consulta-resultado-titulo">
                      #{item.numero_servicio} — {item.beneficiarios?.nombre_completo || 'Sin nombre'}
                    </span>
                    <span className="consulta-resultado-meta">
                      {item.caserios?.zonas?.nombre_zona || 'Sin zona'} ·{' '}
                      {item.caserios?.nombre_caserio || 'Sin caserío'} · Medidor:{' '}
                      <b>{item.medidor_numero || 'S/N'}</b>
                    </span>
                  </span>
                  <span className="consulta-resultado-accion">Ver historial →</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {errorMsg && <p className="consulta-error">{errorMsg}</p>}
      </section>

      {/* Estado de carga */}
      {cargandoDetalle && (
        <div className="consulta-cargando">
          Cargando ficha del beneficiario e historial de los últimos meses...
        </div>
      )}

      {/* Ficha del Beneficiario + Diagnóstico + Historial */}
      {!cargandoDetalle && acometidaSeleccionada && (
        <div className="consulta-detalle">
          {/* Tarjeta de datos generales */}
          <section className="consulta-ficha">
            <div className="consulta-ficha-cabecera">
              <div>
                <div className="consulta-badges">
                  <span className="consulta-badge azul">
                    Servicio #{acometidaSeleccionada.numero_servicio}
                  </span>
                  <span className={`consulta-badge ${acometidaSeleccionada.activo ? 'verde' : 'gris'}`}>
                    {acometidaSeleccionada.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <h3>{acometidaSeleccionada.beneficiarios?.nombre_completo}</h3>
                <p className="consulta-ubicacion">
                  {acometidaSeleccionada.caserios?.zonas?.nombre_zona || 'Sin zona'} ·{' '}
                  {acometidaSeleccionada.caserios?.nombre_caserio || 'Sin caserío'}
                </p>
              </div>

              <div className="consulta-datos">
                <div>
                  <span>Medidor</span>
                  <strong>{acometidaSeleccionada.medidor_numero || 'S/N'}</strong>
                </div>
                <div>
                  <span>Orden Ruta</span>
                  <strong>{acometidaSeleccionada.orden_ruta ?? '—'}</strong>
                </div>
                <div>
                  <span>Lectura Base</span>
                  <strong>{acometidaSeleccionada.lectura_base ?? 0}</strong>
                </div>
                <div>
                  <span>Teléfono</span>
                  <strong>{acometidaSeleccionada.beneficiarios?.telefono || 'No registrado'}</strong>
                </div>
                <div>
                  <span>DUI</span>
                  <strong>{acometidaSeleccionada.beneficiarios?.dui || 'No registrado'}</strong>
                </div>
              </div>
            </div>

            {/* Banner de Diagnóstico de Consumo */}
            <div className={`consulta-diagnostico ${diagnostico.tono}`}>
              <div className="consulta-diagnostico-texto">
                <h4>{diagnostico.titulo}</h4>
                <p>{diagnostico.detalle}</p>
              </div>
              <div className="consulta-diagnostico-valores">
                <div>
                  <span>Promedio (5 meses ant.)</span>
                  <strong>{diagnostico.promedioAnterior.toFixed(1)} m³</strong>
                </div>
                {diagnostico.ultimoConsumo !== null && (
                  <div>
                    <span>Último Consumo</span>
                    <strong>{diagnostico.ultimoConsumo} m³</strong>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Gráfico comparativo de los últimos meses */}
          {historialCronologico.length > 0 && (
            <section className="consulta-bloque">
              <div className="consulta-bloque-cabecera">
                <h4>Comportamiento de Consumo (Últimos {historialCronologico.length} meses)</h4>
                <span className="consulta-linea-base">
                  Línea base promedio: <strong>{diagnostico.promedioAnterior.toFixed(1)} m³</strong>
                </span>
              </div>

              <div className="consulta-grafico">
                {historialCronologico.map((item, idx) => {
                  const consumo = Number(item.consumo_m3 ?? 0);
                  const esUltimo = idx === historialCronologico.length - 1;
                  const alturaPct = consumo <= 0
                    ? 8
                    : Math.max(12, Math.round((consumo / maxConsumoGrafico) * 100));

                  let tonoBarra = 'azul';
                  if (consumo < 0) tonoBarra = 'rojo';
                  else if (esUltimo && diagnostico.estado === 'ALTO') tonoBarra = 'ambar';
                  else if (esUltimo && diagnostico.estado === 'BAJO') tonoBarra = 'indigo';
                  else if (esUltimo) tonoBarra = 'verde';

                  return (
                    <div key={item.id} className="consulta-barra-item">
                      <span className="consulta-barra-valor">{consumo} m³</span>
                      <div className="consulta-barra-pista">
                        <div
                          style={{ height: `${alturaPct}%` }}
                          className={`consulta-barra ${tonoBarra}`}
                          title={`${formatearPeriodo(item.periodo_mes, item.periodo_anio)}: ${consumo} m³`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="consulta-grafico-etiquetas">
                {historialCronologico.map((item) => (
                  <span key={`lbl-${item.id}`}>
                    {formatearPeriodo(item.periodo_mes, item.periodo_anio)}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Tabla detallada del historial */}
          <section className="consulta-bloque">
            <div className="consulta-bloque-cabecera">
              <h4>Detalle de Lecturas Mensuales</h4>
              {historial.length < 5 && (
                <span className="consulta-badge amarillo">
                  Historial parcial ({historial.length} {historial.length === 1 ? 'mes' : 'meses'} en BD)
                </span>
              )}
            </div>

            <div className="consulta-tabla-scroll">
              <table className="consulta-tabla">
                <thead>
                  <tr>
                    <th>Período</th>
                    <th className="der">Lect. Anterior</th>
                    <th className="der">Lect. Actual</th>
                    <th className="der">Consumo</th>
                    <th>Estado Medidor</th>
                    <th>Observaciones</th>
                  </tr>
                </thead>
                <tbody>
                  {historial.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="consulta-vacio">
                        No hay lecturas registradas para esta acometida.
                      </td>
                    </tr>
                  ) : (
                    historial.map((row, idx) => {
                      const cons = Number(row.consumo_m3 ?? 0);
                      return (
                        <tr key={row.id} className={idx === 0 ? 'es-ultimo' : ''}>
                          <td className="ahora">
                            {formatearPeriodo(row.periodo_mes, row.periodo_anio)}
                            {idx === 0 && <span className="consulta-badge azul mini">Último</span>}
                          </td>
                          <td className="der mono">{row.lectura_anterior}</td>
                          <td className="der mono">{row.lectura_actual}</td>
                          <td className={`der mono fuerte${cons < 0 ? ' negativo' : ''}`}>{cons} m³</td>
                          <td>
                            <span className="consulta-etiqueta">{row.estado_medidor_reportado || 'BUENO'}</span>
                          </td>
                          <td className="observaciones">{row.observaciones || '—'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
