import { useState } from 'react';
import { iniciarSesion } from './authService';
import TemaToggle from '../../shared/ui/TemaToggle';
import LegalView from '../legal/LegalView';
import { PERIODO } from '../../shared/lib/config';

export default function LoginView({ preferencia, onCambiarTema }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mostrarLegal, setMostrarLegal] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await iniciarSesion(email.trim(), password);
    } catch (err) {
      console.error(err);
      // Mensaje genérico: no revela si el correo existe o si falló la contraseña.
      setError(
        err?.status === 429
          ? 'Demasiados intentos. Espera unos minutos e intenta de nuevo.'
          : 'Correo o contraseña incorrectos.'
      );
    } finally {
      setEnviando(false);
    }
  }

  if (mostrarLegal) {
    return (
      <div className="login-page">
        <div style={{ width: '100%', maxWidth: 800 }}>
          <LegalView onCerrar={() => setMostrarLegal(false)} />
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <form onSubmit={handleSubmit} className="login-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <h1>Sistema de Lecturas</h1>
            <p>Inicia sesión para registrar lecturas de {PERIODO.nombreMes.toLowerCase()}.</p>
          </div>
          <TemaToggle preferencia={preferencia} onCambiar={onCambiarTema} />
        </div>

        <div>
          <label className="bloque" htmlFor="correo">
            Correo
          </label>
          <input
            id="correo"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div>
          <label className="bloque" htmlFor="clave">
            Contraseña
          </label>
          <input
            id="clave"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        {error && (
          <div className="error-caja" role="alert">
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primario" disabled={enviando} style={{ minHeight: 44 }}>
          {enviando ? 'Ingresando...' : 'Iniciar sesión'}
        </button>

        <button type="button" className="enlace-legal" onClick={() => setMostrarLegal(true)}>
          Privacidad, seguridad y términos
        </button>
      </form>
    </div>
  );
}
