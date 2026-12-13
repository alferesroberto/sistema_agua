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
  onAbrirLegal
}) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuRef = useRef(null);
  const botonRef = useRef(null);

  const tabs = [
    { id: 'ruta', label: 'Ruta' },
    { id: 'nueva', label: '+ Nueva' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'mapa', label: 'Mapa GPS' },
    { id: 'facturas', label: 'Facturas' },
    { id: 'regalos', label: 'Regalos' },
    { id: 'consulta', label: 'Consultas' },
    { id: 'reportes', label: `Alertas (${casosAtencion})` }
  ];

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

  function seleccionarVista(id) {
    onCambiarVista(id);
    setMenuAbierto(false);
  }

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
        <div className="nav-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`nav-tab${vistaActiva === tab.id ? ' is-activa' : ''}`}
              aria-current={vistaActiva === tab.id ? 'page' : undefined}
              onClick={() => seleccionarVista(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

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
    </header>
  );
}
