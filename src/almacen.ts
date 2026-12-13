// Estado de la app y guardado en el propio iPhone (IndexedDB).
import { signal, effect } from '@preact/signals';
import { get, set, createStore } from 'idb-keyval';
import type { Config, ContenidoDavid, ItemRincon, Logro, PlantillasGuardadas, Tarea } from './tipos';

const db = createStore('desenredo', 'datos');

export const CONFIG_INICIAL: Config = {
  estado: 'normal',
  ultimoCheckin: 0,
  bienvenidaVista: false,
  ordenManual: false,
  modo: 'temporizador',
  minutos: 10,
  sonido: true,
  sorteo: { sinPremio: 0, vistos: [], ciclo: 1 },
};

export const tareas = signal<Tarea[]>([]);
export const logros = signal<Logro[]>([]);
export const config = signal<Config>({ ...CONFIG_INICIAL });
export const rincon = signal<ItemRincon[]>([]);
export const plantillasGuardadas = signal<PlantillasGuardadas>({ propias: [], editadas: {} });
export const contenido = signal<ContenidoDavid>({ mensajes: [], fotos: [], audios: [] });
export const cargado = signal(false);

export function cambiarConfig(cambios: Partial<Config>) {
  config.value = { ...config.value, ...cambios };
}

export function cambiarTarea(id: string, cambios: Partial<Tarea> | ((t: Tarea) => Partial<Tarea>)) {
  tareas.value = tareas.value.map((t) =>
    t.id === id ? { ...t, ...(typeof cambios === 'function' ? cambios(t) : cambios) } : t,
  );
}

export const nuevoId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

const CLAVES = {
  tareas,
  logros,
  config,
  rincon,
  plantillas: plantillasGuardadas,
} as const;

export async function cargar() {
  try {
    const [t, l, c, r, p, cont] = await Promise.all([
      get<Tarea[]>('tareas', db),
      get<Logro[]>('logros', db),
      get<Config>('config', db),
      get<ItemRincon[]>('rincon', db),
      get<PlantillasGuardadas>('plantillas', db),
      get<ContenidoDavid>('contenido', db),
    ]);
    if (t) tareas.value = t;
    if (l) logros.value = l;
    if (c) config.value = { ...CONFIG_INICIAL, ...c, sorteo: { ...CONFIG_INICIAL.sorteo, ...(c.sorteo || {}) } };
    if (r) rincon.value = r;
    if (p) plantillasGuardadas.value = { propias: p.propias || [], editadas: p.editadas || {} };
    if (cont) contenido.value = cont;
  } catch (e) {
    console.warn('No se pudieron leer los datos guardados', e);
  }
  cargado.value = true;
  // A partir de aquí, cada cambio se guarda solo
  for (const [clave, s] of Object.entries(CLAVES)) {
    let primera = true;
    effect(() => {
      const valor = s.value;
      if (primera) {
        primera = false;
        return;
      }
      set(clave, valor, db).catch((e) => console.warn('No se pudo guardar', clave, e));
    });
  }
  effect(() => {
    const valor = contenido.value;
    set('contenido', valor, db).catch(() => {});
  });
}

// Copia de seguridad
export function exportarDatos() {
  return {
    app: 'desenredo',
    version: 1,
    exportadoEn: new Date().toISOString(),
    tareas: tareas.value,
    logros: logros.value,
    config: { ...config.value, sesion: undefined },
    rincon: rincon.value,
    plantillas: plantillasGuardadas.value,
  };
}

export function importarDatos(datos: unknown): boolean {
  const d = datos as ReturnType<typeof exportarDatos>;
  if (!d || d.app !== 'desenredo' || !Array.isArray(d.tareas)) return false;
  tareas.value = d.tareas;
  logros.value = Array.isArray(d.logros) ? d.logros : [];
  config.value = { ...CONFIG_INICIAL, ...(d.config || {}), sesion: undefined };
  rincon.value = Array.isArray(d.rincon) ? d.rincon : [];
  plantillasGuardadas.value = d.plantillas || { propias: [], editadas: {} };
  return true;
}
