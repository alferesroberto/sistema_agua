import { useMemo, useState } from 'react';
import { cerrarSesion } from '../features/auth/authService';
import { useSesion } from '../features/auth/useSesion';
import LoginView from '../features/auth/LoginView';
import { usePadron } from '../features/acometidas/usePadron';
import { useFiltros } from '../features/acometidas/useFiltros';
import { useAccionesAcometida } from '../features/acometidas/useAccionesAcometida';
import { resumenAvance } from '../features/acometidas/padron';
import PeriodoGate, { mensajePeriodo } from '../features/periodo/PeriodoGate';
import { useColaLecturas } from '../features/lecturas/useColaLecturas';
import { aplicarPendientes } from '../features/lecturas/pendientes';
import BarraSincronizacion from '../features/lecturas/BarraSincronizacion';
import NuevaAcometidaView from '../features/acometidas/NuevaAcometidaView';
import RutaLecturaView from '../features/ruta/RutaLecturaView';
import DashboardView from '../features/dashboard/DashboardView';
import MapaView from '../features/mapa/MapaView';
import ConsultaView from '../features/consulta/ConsultaView';
import ReportesView from '../features/reportes/ReportesView';
import FacturacionView from '../features/facturacion/FacturacionView';
import FinanzasView from '../features/finanzas/FinanzasView';
import { useEsAdmin } from '../features/auth/useEsAdmin';
import RegalosView from '../features/regalos/RegalosView';
import LegalView from '../features/legal/LegalView';
import Navbar from '../shared/ui/Navbar';
import NotificacionesProvider from '../shared/ui/NotificacionesProvider';
import { useNotificar } from '../shared/ui/useNotificar';
import { useTema } from '../shared/hooks/useTema';
import { mensajeDeError } from '../shared/lib/errores';
import { PERIODO } from '../shared/lib/config';

export default function App() {
  return (
    <NotificacionesProvider>
      <Raiz />
    </NotificacionesProvider>
  );
}

function Raiz() {
  const sesion = useSesion();
  const tema = useTema();

  if (sesion === undefined) {
    return <div className="pantalla-carga">Verificando sesión...</div>;
  }

  if (!sesion) {
    return <LoginView preferencia={tema.preferencia} onCambiarTema={tema.setPreferencia} />;
  }

  return <PeriodoGate>{(periodo) => <AppAutenticada tema={tema} periodo={periodo} />}</PeriodoGate>;
}

function AppAutenticada({ tema, periodo }) {
  const avisoPeriodo = mensajePeriodo(periodo);
  const notificar = useNotificar();
  const [vistaActiva, setVistaActiva] = useState('ruta');
  const [mostrarLegal, setMostrarLegal] = useState(false);
  const esAdmin = useEsAdmin();

  const padronServidor = usePadron();
  const cola = useColaLecturas({ alSincronizar: padronServidor.recargar });

  // Las lecturas guardadas en el teléfono cuentan como leídas aunque aún no se hayan enviado.
  const acometidasConPendientes = useMemo(
    () => aplicarPendientes(padronServidor.acometidas, cola.pendientes),
    [padronServidor.acometidas, cola.pendientes]
  );
  const padron = useMemo(
    () => ({ ...padronServidor, acometidas: acometidasConPendientes }),
    [padronServidor, acometidasConPendientes]
  );

  const filtros = useFiltros(padron.acometidas);
  const acciones = useAccionesAcometida({ acometidas: padron.acometidas, recargar: padron.recargar });
  const resumen = useMemo(() => resumenAvance(padron.acometidas), [padron.acometidas]);

  async function alLecturaGuardada() {
    await cola.refrescar();
    cola.sincronizar(); // sin await: la pantalla vuelve a la lista de inmediato
  }

  async function handleCerrarSesion() {
    try {
      await cerrarSesion();
    } catch (error) {
      notificar.error(mensajeDeError(error, 'No se pudo cerrar sesión.'));
    }
  }

  if (padron.cargando) {
    return <div className="pantalla-carga">Cargando padrón activo y lecturas de {PERIODO.nombreMes.toLowerCase()}...</div>;
  }

  function irARuta() {
    padron.recargar();
    setVistaActiva('ruta');
  }

  return (
    <div className="app-shell">
      <Navbar
        vistaActiva={vistaActiva}
        onCambiarVista={setVistaActiva}
        totalLeidos={resumen.totalLeidos}
        totalActivos={resumen.totalActivos}
        porcentajeAvance={resumen.porcentajeAvance}
        casosAtencion={resumen.casosAtencion.length}
        onActualizar={() => padron.recargar()}
        onCerrarSesion={handleCerrarSesion}
        preferencia={tema.preferencia}
        onCambiarTema={tema.setPreferencia}
        onAbrirLegal={() => setMostrarLegal(true)}
        mostrarFinanzas={esAdmin}
      />

      <BarraSincronizacion
        pendientes={cola.pendientes}
        enLinea={cola.enLinea}
        sincronizando={cola.sincronizando}
        onSincronizar={cola.sincronizar}
        onReintentar={cola.reintentar}
        onDescartar={cola.descartar}
      />

      {avisoPeriodo && vistaActiva === 'ruta' && !mostrarLegal && (
        <div className="barra-sync" role="status">
          <b>{avisoPeriodo}</b>
        </div>
      )}

      {mostrarLegal && <LegalView onCerrar={() => setMostrarLegal(false)} />}

      {!mostrarLegal && vistaActiva === 'nueva' && (
        <NuevaAcometidaView
          zonas={padron.zonas}
          caserios={padron.caserios}
          onGuardado={irARuta}
          onCancelar={() => setVistaActiva('ruta')}
        />
      )}

      {!mostrarLegal && vistaActiva === 'ruta' && (
        <RutaLecturaView
          zonas={padron.zonas}
          acometidas={padron.acometidas}
          filtros={filtros}
          listas={filtros.listas}
          acciones={acciones}
          onLecturaGuardada={alLecturaGuardada}
          capturaAbierta={!avisoPeriodo}
        />
      )}

      {!mostrarLegal && vistaActiva === 'dashboard' && (
        <DashboardView acometidasActivas={resumen.activas} resumen={resumen} />
      )}

      {!mostrarLegal && vistaActiva === 'mapa' && (
        <MapaView
          zonas={padron.zonas}
          totalActivas={resumen.totalActivos}
          acometidasFiltradas={filtros.listas.enRuta}
          filtroZona={filtros.filtroZona}
          setFiltroZona={filtros.setFiltroZona}
        />
      )}

      {!mostrarLegal && vistaActiva === 'facturas' && (
        <FacturacionView zonas={padron.zonas} acometidasActivas={resumen.activas} fechaInicioPeriodo={periodo.vigente?.fecha_inicio} />
      )}

      {!mostrarLegal && vistaActiva === 'regalos' && (
        <RegalosView zonas={padron.zonas} acometidasActivas={resumen.activas} />
      )}

      {!mostrarLegal && esAdmin && vistaActiva === 'finanzas' && <FinanzasView />}

      {!mostrarLegal && vistaActiva === 'consulta' && <ConsultaView />}

      {!mostrarLegal && vistaActiva === 'reportes' && (
        <ReportesView
          acometidasActivas={resumen.activas}
          casosAtencion={resumen.casosAtencion}
          totalLeidos={resumen.totalLeidos}
        />
      )}
    </div>
  );
}
