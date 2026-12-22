import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { buscarAcometidas, cargarFicha } from './consultaApi';
import { analizarConsumo, formatearPeriodo } from './analisisConsumo';
import { mensajeDeError } from '../../shared/lib/errores';
import CorregirLectura from './CorregirLectura';

export default function ConsultaView({ acometidaIdInicial = null }) {
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);

  const [ficha, setFicha] = useState(null); // { acometida, historial, duiEnmascarado }
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [corrigiendoId, setCorrigiendoId] = useState(null);

  // Cada petición lleva un número: solo la más reciente puede actualizar la pantalla.
  const peticionFicha = useRef(0);
  const peticionBusqueda = useRef(0);

  async function abrirFicha(acometidaId) {
    const numero = ++peticionFicha.current;
    setCargandoDetalle(true);
    setErrorMsg('');

    try {
      const datos = await cargarFicha(acometidaId);
      if (numero !== peticionFicha.current) return;
      setFicha(datos);
      setResultados([]);
    } catch (err) {
      if (numero !== peticionFicha.current) return;
      setErrorMsg(mensajeDeError(err, 'Error al cargar el historial de lecturas del beneficiario.'));
    } finally {
      if (numero === peticionFicha.current) setCargandoDetalle(false);
    }
  }

  // Abrir directamente una acometida (por ejemplo desde la lista de ruta o un QR).
  useEffect(() => {
    if (acometidaIdInicial) abrirFicha(acometidaIdInicial);
  }, [acometidaIdInicial]);

  // Búsqueda con debounce.
  useEffect(() => {
    const numero = ++peticionBusqueda.current;
    const termino = busqueda.trim();

    if (!termino) return undefined;

    const timer = setTimeout(async () => {
      setBuscando(true);
      setErrorMsg('');
      try {
        const encontrados = await buscarAcometidas(termino);
        if (numero === peticionBusqueda.current) setResultados(encontrados);
      } catch (err) {
        if (numero === peticionBusqueda.current) {
          setErrorMsg(mensajeDeError(err, 'No se pudo completar la búsqueda. Verifica tu conexión.'));
        }
      } finally {
        if (numero === peticionBusqueda.current) setBuscando(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [busqueda]);

  // Con el campo vacío no se muestran resultados ni el aviso "Buscando..." aunque quede algo en el estado.
  const hayTermino = busqueda.trim() !== '';
  const resultadosVisibles = hayTermino ? resultados : [];

  const historial = ficha?.historial;
  const acometida = ficha?.acometida;

  const diagnostico = useMemo(() => analizarConsumo(historial ?? []), [historial]);

  // Orden cronológico (de más antiguo a más reciente) para dibujar las barras.
  const historialCronologico = useMemo(() => [...(historial ?? [])].reverse(), [historial]);
  const maxConsumoGrafico = useMemo(
    () => Math.max(...historialCronologico.map((h) => Math.max(0, Number(h.consumo_m3 || 0))), 10),
    [historialCronologico]
  );

  return (
    <div className="consulta-vista">
      <section className="consulta-buscador">
        <h2>Consulta de Beneficiario e Historial de Consumo</h2>
        <p className="consulta-buscador-ayuda">
          Busca por número de servicio, medidor o nombre completo para analizar sus últimos meses.
        </p>

        <div className="consulta-campo">
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Ej. 396, 20932 o Claudia Alejandrina Estrada..."
            aria-label="Buscar beneficiario"
            maxLength={100}
          />
          {buscando && hayTermino && <span className="consulta-buscando">Buscando...</span>}

          {resultadosVisibles.length > 0 && (
            <div className="consulta-resultados">
              {resultadosVisibles.map((item) => (
                <button key={item.id} type="button" onClick={() => abrirFicha(item.id)} className="consulta-resultado">
                  <span className="consulta-resultado-info">
                    <span className="consulta-resultado-titulo">
                      #{item.numero_servicio} — {item.beneficiarios?.nombre_completo || 'Sin nombre'}
                    </span>
                    <span className="consulta-resultado-meta">
                      {item.caserios?.zonas?.nombre_zona || 'Sin zona'} · {item.caserios?.nombre_caserio || 'Sin caserío'} ·
                      Medidor: <b>{item.medidor_numero || 'S/N'}</b>
                    </span>
                  </span>
                  <span className="consulta-resultado-accion">Ver historial →</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="consulta-error" role="alert">
            {errorMsg}
          </p>
        )}
      </section>

      {cargandoDetalle && (
        <div className="consulta-cargando">Cargando ficha del beneficiario e historial de los últimos meses...</div>
      )}

      {!cargandoDetalle && acometida && (
        <div className="consulta-detalle">
          <section className="consulta-ficha">
            <div className="consulta-ficha-cabecera">
              <div>
                <div className="consulta-badges">
                  <span className="consulta-badge azul">Servicio #{acometida.numero_servicio}</span>
                  <span className={`consulta-badge ${acometida.activo ? 'verde' : 'gris'}`}>
                    {acometida.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <h3>{acometida.beneficiarios?.nombre_completo}</h3>
                <p className="consulta-ubicacion">
                  {acometida.caserios?.zonas?.nombre_zona || 'Sin zona'} · {acometida.caserios?.nombre_caserio || 'Sin caserío'}
                </p>
              </div>

              <div className="consulta-datos">
                <div>
                  <span>Medidor</span>
                  <strong>{acometida.medidor_numero || 'S/N'}</strong>
                </div>
                <div>
                  <span>Orden Ruta</span>
                  <strong>{acometida.orden_ruta ?? '—'}</strong>
                </div>
                <div>
                  <span>Lectura Base</span>
                  <strong>{acometida.lectura_base ?? 0}</strong>
                </div>
                <div>
                  <span>Teléfono</span>
                  <strong>{acometida.beneficiarios?.telefono || 'No registrado'}</strong>
                </div>
                <div>
                  <span>DUI</span>
                  <strong>{ficha.duiEnmascarado || 'No registrado'}</strong>
                </div>
              </div>
            </div>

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
                  const alturaPct = consumo <= 0 ? 8 : Math.max(12, Math.round((consumo / maxConsumoGrafico) * 100));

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
                  <span key={`lbl-${item.id}`}>{formatearPeriodo(item.periodo_mes, item.periodo_anio)}</span>
                ))}
              </div>
            </section>
          )}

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
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {historial.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="consulta-vacio">
                        No hay lecturas registradas para esta acometida.
                      </td>
                    </tr>
                  ) : (
                    historial.map((fila, idx) => {
                      const consumo = Number(fila.consumo_m3 ?? 0);
                      return (
                        <Fragment key={fila.id}>
                          <tr className={idx === 0 ? 'es-ultimo' : ''}>
                            <td className="ahora">
                              {formatearPeriodo(fila.periodo_mes, fila.periodo_anio)}
                              {idx === 0 && <span className="consulta-badge azul mini">Último</span>}
                              {fila.corregida && (
                                <span className="consulta-badge amarillo mini" title={fila.motivo_correccion || ''}>
                                  Corregida
                                </span>
                              )}
                            </td>
                            <td className="der mono">{fila.lectura_anterior}</td>
                            <td className="der mono">{fila.lectura_actual}</td>
                            <td className={`der mono fuerte${consumo < 0 ? ' negativo' : ''}`}>{consumo} m³</td>
                            <td>
                              <span className="consulta-etiqueta">{fila.estado_medidor_reportado || 'BUENO'}</span>
                            </td>
                            <td className="observaciones">{fila.observaciones || '—'}</td>
                            <td>
                              <button type="button" className="btn btn-chico" onClick={() => setCorrigiendoId(corrigiendoId === fila.id ? null : fila.id)}>
                                Corregir
                              </button>
                            </td>
                          </tr>
                          {corrigiendoId === fila.id && (
                            <tr>
                              <td colSpan={7}>
                                <CorregirLectura
                                  fila={fila}
                                  onCancelar={() => setCorrigiendoId(null)}
                                  onGuardada={() => {
                                    setCorrigiendoId(null);
                                    abrirFicha(acometida.id);
                                  }}
                                />
                              </td>
                            </tr>
                          )}
                        </Fragment>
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
