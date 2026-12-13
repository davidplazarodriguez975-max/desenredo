import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import { cargar, config } from './almacen';
import { actualizarContenido } from './contenido';
import './estilos.css';

// Actualizaciones de la app: se aplican en silencio cuando la app pasa a segundo plano
// (nunca en mitad de un temporizador).
let hayVersionNueva = false;
const actualizar = registerSW({
  immediate: true,
  onNeedRefresh() {
    hayVersionNueva = true;
  },
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && hayVersionNueva && !config.value.sesion) {
    hayVersionNueva = false;
    actualizar(true);
  }
});

async function iniciar() {
  await cargar();
  render(<App />, document.getElementById('app')!);
  // Pide al iPhone que no borre los datos de la app
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* no pasa nada */
  }
  actualizarContenido();
}
iniciar();
