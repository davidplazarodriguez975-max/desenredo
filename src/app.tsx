import { useEffect, useState } from 'preact/hooks';
import { config, cambiarConfig } from './almacen';
import { comprobarNuevoDia, necesitaCheckin } from './logica';
import { ir, irInicio, pantalla, type Pantalla } from './ui';
import { Aviso } from './componentes/comunes';
import { Celebracion } from './componentes/Celebracion';
import { Instalacion } from './pantallas/Instalacion';
import { Bienvenida, Tutorial } from './pantallas/Bienvenida';
import { Checkin } from './pantallas/Checkin';
import { Ahora } from './pantallas/Ahora';
import { Todas } from './pantallas/Todas';
import { Bloqueo, Respirar } from './pantallas/Bloqueo';
import { Sesion } from './pantallas/Sesion';
import { Hoy, Rincon } from './pantallas/HoyRincon';
import { Ajustes, Plantillas } from './pantallas/Ajustes';
import { Hojas } from './pantallas/Hojas';

export function esInstalada() {
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches
  );
}

function pantallaInicial(): Pantalla {
  if (!esInstalada() && !sessionStorage.getItem('desenredo-vistazo')) return 'instalacion';
  if (!config.value.bienvenidaVista) return 'bienvenida';
  if (config.value.sesion) return 'sesion';
  if (necesitaCheckin()) return 'checkin';
  return 'ahora';
}

export function App() {
  const [listo, setListo] = useState(false);
  useEffect(() => {
    comprobarNuevoDia();
    pantalla.value = pantallaInicial();
    setListo(true);
    // Al volver a la app después de un rato: nuevo día y, si hace falta, el check-in
    const alVolver = () => {
      if (document.visibilityState !== 'visible') return;
      comprobarNuevoDia();
      if (pantalla.value === 'ahora' && necesitaCheckin() && !config.value.sesion) ir('checkin');
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, []);
  if (!listo) return null;

  const terminarBienvenida = () => {
    cambiarConfig({ bienvenidaVista: true });
    if (necesitaCheckin()) ir('checkin', { reemplazar: true });
    else irInicio();
  };

  let vista;
  switch (pantalla.value) {
    case 'instalacion':
      vista = <Instalacion alSaltar={() => {
        sessionStorage.setItem('desenredo-vistazo', '1');
        pantalla.value = config.value.bienvenidaVista ? (necesitaCheckin() ? 'checkin' : 'ahora') : 'bienvenida';
      }} />;
      break;
    case 'bienvenida': vista = <Bienvenida alSeguir={() => ir('tutorial', { reemplazar: true })} />; break;
    case 'tutorial': vista = <Tutorial alTerminar={terminarBienvenida} />; break;
    case 'checkin': vista = <Checkin />; break;
    case 'todas': vista = <Todas />; break;
    case 'bloqueo': vista = <Bloqueo />; break;
    case 'respirar': vista = <Respirar />; break;
    case 'sesion': vista = <Sesion />; break;
    case 'hoy': vista = <Hoy />; break;
    case 'rincon': vista = <Rincon />; break;
    case 'ajustes': vista = <Ajustes />; break;
    case 'plantillas': vista = <Plantillas />; break;
    default: vista = <Ahora />;
  }
  return (
    <>
      {/* Campo invisible: permite abrir el teclado de iOS en el mismo toque que abre «Apuntar» */}
      <input id="foco-teclado" aria-hidden="true" tabIndex={-1} />
      <div key={pantalla.value}>{vista}</div>
      <Hojas />
      <Celebracion />
      <Aviso />
    </>
  );
}
