function IconoTema({ tipo }) {
  const comunes = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false'
  };

  if (tipo === 'claro') {
    return (
      <svg {...comunes}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }

  if (tipo === 'oscuro') {
    return (
      <svg {...comunes}>
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    );
  }

  return (
    <svg {...comunes}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

export default function TemaToggle({ preferencia, onCambiar }) {
  const opciones = [
    { id: 'sistema', etiqueta: 'Tema del sistema' },
    { id: 'claro', etiqueta: 'Tema claro' },
    { id: 'oscuro', etiqueta: 'Tema oscuro' }
  ];

  return (
    <div className="tema-toggle" role="group" aria-label="Tema de la aplicación">
      {opciones.map((op) => {
        const activo = preferencia === op.id;
        return (
          <button
            key={op.id}
            type="button"
            className={activo ? 'is-activo' : ''}
            onClick={() => onCambiar(op.id)}
            aria-label={op.etiqueta}
            aria-pressed={activo}
            title={op.etiqueta}
          >
            <IconoTema tipo={op.id} />
          </button>
        );
      })}
    </div>
  );
}
