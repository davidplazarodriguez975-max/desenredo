// Sesiones de trabajo: temporizador o modo concentración.
import { config, cambiarConfig, tareas } from './almacen';
import { pasoActual, registrarTiempo } from './logica';
import { prepararSonido } from './sonido';
import { ir } from './ui';
import type { Modo, Sesion } from './tipos';

export function iniciarSesion(o: { tareaId?: string; modo: Modo; minutos?: number; origen: 'normal' | 'bloqueo'; paso?: string }) {
  const t = o.tareaId ? tareas.value.find((x) => x.id === o.tareaId) : undefined;
  const minima = !!t && config.value.minimaDe === t.id;
  const ahora = Date.now();
  const minutos = o.minutos ?? config.value.minutos;
  const sesion: Sesion = {
    tareaId: t?.id,
    titulo: t?.titulo ?? 'Un paso pequeño',
    paso: o.paso ?? (minima ? t?.minima : t ? pasoActual(t)?.texto : undefined),
    modo: o.modo,
    inicio: ahora,
    minutos: o.modo === 'temporizador' ? minutos : undefined,
    fin: o.modo === 'temporizador' ? ahora + minutos * 60000 : undefined,
    origen: o.origen,
    minima,
  };
  prepararSonido();
  // Recuerda el último modo y los últimos minutos que eligió (no los 2 min del bloqueo)
  cambiarConfig(o.origen === 'normal' ? { sesion, modo: o.modo, minutos: o.modo === 'temporizador' ? minutos : config.value.minutos } : { sesion });
  ir('sesion');
}

/** Tiempo trabajado de verdad (descontando pausas). */
export function tiempoTrabajado(s: Sesion, ahora = Date.now()) {
  if (s.modo === 'concentracion') return ahora - s.inicio;
  const total = (s.minutos ?? 0) * 60000;
  const restante = s.pausadaEn ? s.restanteMs ?? 0 : Math.max(0, (s.fin ?? ahora) - ahora);
  return total - restante;
}

export function terminarSesion() {
  const s = config.value.sesion;
  if (s) registrarTiempo(s.titulo, tiempoTrabajado(s));
  cambiarConfig({ sesion: undefined });
}
