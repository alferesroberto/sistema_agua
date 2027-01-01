import { useEffect, useRef, useState } from 'react';
import TemaToggle from './TemaToggle';
import { PERIODO } from '../lib/config';

export default function Navbar({
  vistaActiva,
  onCambiarVista,
  totalLeidos,
  totalActivos,
  porcentajeAvance,
  casosAtencion,
  onActualizar,
  onCerrarSesion,
  preferencia,
  onCambiarTema,
  onAbrirLegal,
  mostrarFinanzas = false
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuRef = useRef(null);
  const botonRef = useRef(null);

  // Secciones por tarea. Regalos va aparte porque solo se usa en la temporada de diciembre.
  const secciones = [
    {
      id: 'lecturas',
      label: 'Lecturas',
      icono: 'M3 12h4l2-7 4 14 2-7h6',
      vistas: [
        { id: 'ruta', label: 'Ruta' },
        { id: 'nueva', label: '+ Nueva' },
        { id: 'mapa', label: 'Mapa GPS' },
        { id: 'consulta', label: 'Consultas' }
      ]
    },
    { id: 'cobro', label: 'Cobro', icono: 'M12 3v18M16 7H10a3 3 0 000 6h4a3 3 0 010 6H8', vistas: [{ id: 'facturas', label: 'Facturas' }] },
    {
      id: 'resumen',
      label: 'Resumen',
      icono: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
      vistas: [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'reportes', label: `Alertas (${casosAtencion})` }
      ]
    },
    ...(mostrarFinanzas
      ? [{ id: 'finanzas', label: 'Finanzas', icono: 'M3 10l9-6 9 6M5 10v9M19 10v9M9 19v-6M15 19v-6M3 19h18', vistas: [{ id: 'finanzas', label: 'Finanzas' }] }]
      : []),
    { id: 'regalos', label: 'Regalos', icono: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7a3 3 0 110-4c2 0 3 2 0 4z', vistas: [{ id: 'regalos', label: 'Regalos' }] }
  ];
  const seccionActiva = secciones.find((sec) => sec.vistas.some((v) => v.id === vistaActiva)) ?? secciones[0];

  // Cierra el menú con la tecla Escape y al hacer clic fuera de él.
  useEffect(() => {
    if (!menuAbierto) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuAbierto(false);
        botonRef.current?.focus();
      }
    }

    function handleClickFuera(event) {
      const dentroMenu = menuRef.current?.contains(event.target);
      const enBoton = botonRef.current?.contains(event.target);
      if (!dentroMenu && !enBoton) setMenuAbierto(false);
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handleClickFuera);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handleClickFuera);
    };
  }, [menuAbierto]);

  // Si la pantalla pasa a escritorio, el menú desplegable ya no es necesario.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    function handleChange(event) {
      if (event.matches) setMenuAbierto(false);
    }

    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  function ejecutarAccion(accion) {
    setMenuAbierto(false);
    accion?.();
  }

  return (
    <header className="navbar">
      <div className="navbar-top">
        <div className="navbar-marca">
          <h2>Sistema de Lecturas — {PERIODO.etiqueta}</h2>
          <span className="navbar-avance">
            Avance: <b>{totalLeidos}</b> de <b>{totalActivos}</b> activos ({porcentajeAvance}%)
          </span>
        </div>

        <div className="navbar-acciones navbar-acciones-escritorio">
          <TemaToggle preferencia={preferencia} onCambiar={onCambiarTema} />
          <button type="button" className="btn" onClick={onAbrirLegal}>
            Legal
          </button>
          <button type="button" className="btn" onClick={onActualizar}>
            Actualizar
          </button>
          <button type="button" className="btn btn-peligro" onClick={onCerrarSesion}>
            Salir
          </button>
        </div>

        <button
          ref={botonRef}
          type="button"
          className="menu-toggle"
          aria-expanded={menuAbierto}
          aria-controls="menu-principal"
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuAbierto((abierto) => !abierto)}
        >
          <span className="menu-toggle-barras" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="menu-toggle-texto">Menú</span>
        </button>
      </div>

      <nav
        id="menu-principal"
        ref={menuRef}
        className={`nav-menu${menuAbierto ? ' is-abierto' : ''}`}
        aria-label="Navegación principal"
      >
        <div className="nav-menu-acciones">
          <TemaToggle preferencia={preferencia} onCambiar={onCambiarTema} />
          <button type="button" className="btn" onClick={() => ejecutarAccion(onAbrirLegal)}>
            Legal
          </button>
          <button type="button" className="btn" onClick={() => ejecutarAccion(onActualizar)}>
            Actualizar
          </button>
          <button type="button" className="btn btn-peligro" onClick={() => ejecutarAccion(onCerrarSesion)}>
            Salir
          </button>
        </div>
      </nav>

      <nav className="nav-secciones" aria-label="Secciones">
        {secciones.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className={`nav-seccion${seccionActiva.id === sec.id ? ' is-activa' : ''}`}
            aria-current={seccionActiva.id === sec.id ? 'page' : undefined}
            onClick={() => onCambiarVista(sec.vistas.some((v) => v.id === vistaActiva) ? vistaActiva : sec.vistas[0].id)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={sec.icono} />
            </svg>
            <span>{sec.label}</span>
          </button>
        ))}
      </nav>

      {seccionActiva.vistas.length > 1 && (
        <div className="nav-sub" role="tablist" aria-label={seccionActiva.label}>
          {seccionActiva.vistas.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={vistaActiva === v.id}
              className={`nav-sub-tab${vistaActiva === v.id ? ' is-activa' : ''}`}
              onClick={() => onCambiarVista(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
