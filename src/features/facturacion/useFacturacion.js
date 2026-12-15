import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cargarFacturas, generarFacturas, registrarPago, otorgarProrroga } from './api';
import { dinero } from './formato';
import { mensajeDeError } from '../../shared/lib/errores';
import { useNotificar } from '../../shared/ui/useNotificar';
import { PERIODO } from '../../shared/lib/config';

/** Facturas del período en curso unidas a los datos del padrón, más el resumen de montos. */
export function useFacturacion(acometidas) {
  const notificar = useNotificar();
  const [facturas, setFacturas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [generando, setGenerando] = useState(false);
  const ultimaPeticion = useRef(0);

  const recargar = useCallback(async () => {
    const numero = ++ultimaPeticion.current;
    try {
      const filas = await cargarFacturas(PERIODO);
      if (numero === ultimaPeticion.current) setFacturas(filas);
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudieron cargar las facturas.'));
    } finally {
      if (numero === ultimaPeticion.current) setCargando(false);
    }
  }, [notificar]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  // Une cada factura con su acometida (nombre, zona, caserío, medidor).
  const filas = useMemo(() => {
    const porId = new Map(acometidas.map((a) => [a.id, a]));
    return facturas
      .map((f) => ({ ...f, acometida: porId.get(f.acometida_id) ?? null }))
      .filter((f) => f.acometida);
  }, [facturas, acometidas]);

  const resumen = useMemo(() => {
    const suma = (campo) => filas.reduce((total, f) => total + Number(f[campo] ?? 0), 0);
    return {
      cantidad: filas.length,
      facturado: suma('total_a_pagar'),
      pagado: suma('pagado'),
      saldo: suma('saldo'),
      porRevisar: filas.filter((f) => f.revisar).length
    };
  }, [filas]);

  async function generar({ fechaHasta, fechaCobro }) {
    setGenerando(true);
    try {
      const r = await generarFacturas({ mes: PERIODO.mes, anio: PERIODO.anio, fechaHasta, fechaCobro });
      await recargar();
      if (!r?.generadas) notificar.info('No había facturas nuevas por generar.');
      else notificar.exito(`${r.generadas} factura(s) generada(s).`);
      if (r?.sin_factura > 0) notificar.info(`${r.sin_factura} acometida(s) activa(s) siguen sin factura (aún sin lectura).`);
      return r;
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudieron generar las facturas.'));
      return null;
    } finally {
      setGenerando(false);
    }
  }

  /** Registra un cobro y refresca la lista. Devuelve true si se guardó. */
  async function cobrar(factura, monto, nota) {
    try {
      await registrarPago({ facturaId: factura.id, monto, nota });
      await recargar();
      notificar.exito(`Cobro de ${dinero(monto)} registrado (${factura.numero_recibo}).`);
      return true;
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo registrar el cobro.'));
      return false;
    }
  }

  async function darProrroga(factura, motivo) {
    try {
      await otorgarProrroga({ facturaId: factura.id, motivo });
      await recargar();
      notificar.exito(`Prórroga registrada (${factura.numero_recibo}): el próximo mes no se cobra multa.`);
      return true;
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo registrar la prórroga.'));
      return false;
    }
  }

  return { filas, resumen, cargando, generando, generar, recargar, cobrar, darProrroga };
}
