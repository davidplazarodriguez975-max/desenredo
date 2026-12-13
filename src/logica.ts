// Reglas de la app: qué toca ahora, orden sugerido, mensajes, sorpresas y paso de día.
import { computed } from '@preact/signals';
import { config, contenido, logros, nuevoId, rincon, tareas, cambiarConfig, cambiarTarea } from './almacen';
import { MENSAJES, PASO_HECHO, DIVIDIR } from './mensajes';
import type { Duracion, Energia, Estado, Logro, Momento, Tarea, TipoLogro, Tono, ItemRincon } from './tipos';
import { celebrar, toast } from './ui';

// ---------- Días ----------
// El día «lógico» empieza a las 4:00, para que lo apuntado de madrugada no pase a «de ayer».
const pad = (n: number) => String(n).padStart(2, '0');
const fechaISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const diaLogico = (t = Date.now()) => fechaISO(new Date(t - 4 * 3600 * 1000));
export const hoyCalendario = () => fechaISO(new Date());
export function diasEntre(a: string, b: string) {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
}

// ---------- Estados ----------
export const ESTADOS: { id: Estado; nombre: string }[] = [
  { id: 'con_pilas', nombre: 'Con pilas' },
  { id: 'normal', nombre: 'Normal' },
  { id: 'cansada', nombre: 'Cansada' },
  { id: 'agobiada', nombre: 'Agobiada' },
  { id: 'de_bajon', nombre: 'De bajón' },
];
export const nombreEstado = (e: Estado) => ESTADOS.find((x) => x.id === e)?.nombre ?? 'Normal';
export const tonoDe = (e: Estado): Tono =>
  e === 'con_pilas' ? 'gracioso' : e === 'normal' ? 'neutro' : e === 'agobiada' ? 'calmante' : 'carinoso';
export const estadoBajo = (e: Estado) => e === 'cansada' || e === 'agobiada' || e === 'de_bajon';

/** ¿Encaja la tarea con cómo está ahora? */
export function encaja(t: Tarea, e: Estado) {
  if (e === 'con_pilas') return true;
  if (e === 'normal') return t.energia !== 'alta';
  return t.energia === 'baja' || !!t.minima; // en estados bajos se ofrece la versión mínima
}
/** En estados bajos, las tareas que no son de energía baja se proponen en su versión mínima. */
export const proponerMinima = (t: Tarea, e: Estado) => estadoBajo(e) && t.energia !== 'baja' && !!t.minima;

const RANGO_DUR: Record<Duracion, number> = { rapida: 0, corta: 1, larga: 2 };
const RANGO_EN: Record<Energia, number> = { baja: 0, media: 1, alta: 2 };
const esfuerzo = (t: Tarea, e: Estado) =>
  proponerMinima(t, e) ? 1 : RANGO_DUR[t.duracion] * 3 + RANGO_EN[t.energia];
export const vence = (t: Tarea) => !!t.fechaLimite && t.fechaLimite <= hoyCalendario();

/**
 * Orden sugerido: 1) lo que encaja con su estado, 2) lo que vence hoy o ya venció,
 * 3) lo más rápido y sencillo primero, 4) a igualdad, lo más antiguo.
 */
export function ordenSugerido(lista: Tarea[], e: Estado): Tarea[] {
  return [...lista].sort(
    (a, b) =>
      Number(encaja(b, e)) - Number(encaja(a, e)) ||
      Number(vence(b)) - Number(vence(a)) ||
      esfuerzo(a, e) - esfuerzo(b, e) ||
      a.creadaEn - b.creadaEn,
  );
}

export const pendientes = computed(() => tareas.value.filter((t) => !t.hechaEn && !t.dividida));

/** Lista en el orden que manda: el suyo (si ha ordenado a mano) o el sugerido. */
export const listaOrdenada = computed(() => {
  const p = pendientes.value;
  return config.value.ordenManual ? [...p].sort((a, b) => a.orden - b.orden) : ordenSugerido(p, config.value.estado);
});

const hoyAplazada = (t: Tarea) => !!t.aplazadaEn && diaLogico(t.aplazadaEn) === diaLogico();
function aplazadasAlFinal(lista: Tarea[]) {
  return [
    ...lista.filter((t) => !hoyAplazada(t)),
    ...lista.filter(hoyAplazada).sort((a, b) => (a.aplazadaEn ?? 0) - (b.aplazadaEn ?? 0)),
  ];
}

/** Cola de «Ahora»: lo que encaja primero; lo que no encaja, aparte. */
export const cola = computed(() => {
  const e = config.value.estado;
  const base = listaOrdenada.value;
  return {
    encajan: aplazadasAlFinal(base.filter((t) => encaja(t, e))),
    resto: aplazadasAlFinal(base.filter((t) => !encaja(t, e))),
  };
});

export const tareaActual = computed<Tarea | undefined>(() => {
  const f = config.value.fijada;
  if (f) {
    const t = pendientes.value.find((x) => x.id === f);
    if (t) return t;
  }
  return cola.value.encajan[0];
});

export const pasoActual = (t: Tarea) => t.pasos.find((p) => !p.hecho);

/** La tarea más fácil que encaje con su estado («Elige tú por mí»). */
export function laMasFacil(): Tarea | undefined {
  const e = config.value.estado;
  const encajan = pendientes.value.filter((t) => encaja(t, e));
  const lista = encajan.length ? encajan : pendientes.value;
  return [...lista].sort((a, b) => esfuerzo(a, e) - esfuerzo(b, e) || Number(vence(b)) - Number(vence(a)) || a.creadaEn - b.creadaEn)[0];
}
export function tresOpciones(): Tarea[] {
  const e = config.value.estado;
  return ordenSugerido(pendientes.value, e).slice(0, 3);
}

// ---------- Mensajes ----------
const recientes: string[] = [];
function alAzar<T>(lista: T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}
function sinRepetir(lista: string[]): string {
  const libres = lista.filter((m) => !recientes.includes(m));
  const m = alAzar(libres.length ? libres : lista);
  recientes.push(m);
  if (recientes.length > 12) recientes.shift();
  return m;
}

/** Elige un mensaje según el momento y su estado. Los de David tienen prioridad cuando encajan. */
export function elegirMensaje(momento: Momento, estado = config.value.estado): { texto: string; deDavid: boolean } {
  const deDavid = contenido.value.mensajes
    .filter((m) => m.momento === momento && (!m.estados.length || m.estados.includes(estado)))
    .map((m) => m.texto);
  const prob = estado === 'de_bajon' ? 0.85 : 0.6;
  if (deDavid.length && Math.random() < prob) return { texto: sinRepetir(deDavid), deDavid: true };
  return { texto: sinRepetir(MENSAJES[momento][tonoDe(estado)]), deDavid: false };
}

// ---------- Logros ----------
export function anotarLogro(tipo: TipoLogro, texto: string, detalle?: string) {
  const l: Logro = { id: nuevoId(), tipo, texto, detalle, en: Date.now(), dia: diaLogico() };
  logros.value = [...logros.value, l];
}
export const logrosDeHoy = computed(() => logros.value.filter((l) => l.dia === diaLogico()));

// ---------- Sorpresas ----------
/** Recompensa variable: más o menos 1 de cada 3 tareas, sin patrón fijo. */
function tocaSorpresa(): boolean {
  const n = config.value.sorteo.sinPremio;
  const p = Math.min(0.85, 0.18 + 0.14 * n);
  return Math.random() < p;
}

function poolSorpresas(): ItemRincon[] {
  const c = contenido.value;
  const deDavid: ItemRincon[] = [
    ...c.fotos.map((f) => ({ id: f.id, tipo: 'foto' as const, archivo: f.archivo, titulo: f.titulo, en: 0, deDavid: true })),
    ...c.audios.map((a) => ({ id: a.id, tipo: 'audio' as const, archivo: a.archivo, titulo: a.titulo, en: 0, deDavid: true })),
    ...c.mensajes
      .filter((m) => m.momento === 'sorpresa')
      .map((m) => ({ id: 'msj:' + m.texto.slice(0, 60), tipo: 'mensaje' as const, texto: m.texto, en: 0, deDavid: true })),
  ];
  if (deDavid.length) return deDavid;
  // Si la carpeta de David está vacía, las sorpresas salen del banco por defecto
  return MENSAJES.sorpresa[tonoDe(config.value.estado)].map((t) => ({
    id: 'def:' + t.slice(0, 60), tipo: 'mensaje' as const, texto: t, en: 0, deDavid: false,
  }));
}

export function sortearSorpresa(): ItemRincon | undefined {
  const s = config.value.sorteo;
  if (!tocaSorpresa()) {
    cambiarConfig({ sorteo: { ...s, sinPremio: s.sinPremio + 1 } });
    return undefined;
  }
  const pool = poolSorpresas();
  let vistos = s.vistos;
  let ciclo = s.ciclo;
  let libres = pool.filter((p) => !vistos.includes(p.id));
  if (!libres.length) {
    // Se ha desbloqueado todo: el ciclo vuelve a empezar
    ciclo += 1;
    vistos = [];
    libres = pool;
  }
  const item = { ...alAzar(libres), en: Date.now() };
  cambiarConfig({ sorteo: { sinPremio: 0, vistos: [...vistos, item.id], ciclo } });
  rincon.value = [item, ...rincon.value.filter((r) => r.id !== item.id)];
  return item;
}

// ---------- Acciones sobre tareas ----------
export function siguienteOrden() {
  return tareas.value.reduce((m, t) => Math.max(m, t.orden), 0) + 1;
}

export function completarTarea(t: Tarea, como: 'entera' | 'minima') {
  cambiarTarea(t.id, { hechaEn: Date.now(), hechaComo: como });
  anotarLogro(como === 'minima' ? 'minima' : 'tarea', t.titulo, como === 'minima' ? t.minima : undefined);
  if (config.value.fijada === t.id || config.value.minimaDe === t.id) cambiarConfig({ fijada: undefined, minimaDe: undefined });
  const sorpresa = sortearSorpresa();
  celebrar({ tipo: 'tarea', texto: elegirMensaje('completar'), sorpresa, minima: como === 'minima' });
}

/** «Hecho»: marca el paso actual; si no quedan pasos (o va en versión mínima), la tarea entera. */
export function marcarHecho(t: Tarea, opciones: { entera?: boolean } = {}) {
  const enMinima = config.value.minimaDe === t.id;
  if (enMinima) return completarTarea(t, 'minima');
  const paso = pasoActual(t);
  if (!paso || opciones.entera) return completarTarea(t, 'entera');
  const pasos = t.pasos.map((p) => (p.id === paso.id ? { ...p, hecho: true } : p));
  cambiarTarea(t.id, { pasos });
  anotarLogro('paso', paso.texto, t.titulo);
  if (!pasos.some((p) => !p.hecho)) return completarTarea({ ...t, pasos }, 'entera');
  toast(alAzar(PASO_HECHO), 'logro');
}

export function aplazar(t: Tarea) {
  cambiarTarea(t.id, { aplazadaEn: Date.now() });
  if (config.value.fijada === t.id || config.value.minimaDe === t.id) cambiarConfig({ fijada: undefined, minimaDe: undefined });
}

export function dividir(t: Tarea, trozos: string[]) {
  const limpios = trozos.map((x) => x.trim()).filter(Boolean);
  if (limpios.length < 2) return;
  const ahora = Date.now();
  // Los trozos ocupan el sitio de la tarea original en el orden manual
  const resto = tareas.value.map((x) => (x.orden > t.orden ? { ...x, orden: x.orden + limpios.length } : x));
  const nuevas: Tarea[] = limpios.map((titulo, i) => ({
    id: nuevoId(), titulo, categoria: t.categoria, duracion: t.duracion === 'larga' ? 'corta' : t.duracion,
    energia: t.energia, fechaLimite: t.fechaLimite, pasos: [], creadaEn: ahora + i, dia: diaLogico(), orden: t.orden + 1 + i,
  }));
  tareas.value = [...resto.map((x) => (x.id === t.id ? { ...x, dividida: true } : x)), ...nuevas];
  anotarLogro('dividir', t.titulo, `en ${limpios.length} partes`);
  if (config.value.fijada === t.id) cambiarConfig({ fijada: nuevas[0].id });
  celebrar({ tipo: 'dividir', texto: { texto: alAzar(DIVIDIR), deDavid: false } });
}

export function borrarTarea(id: string) {
  tareas.value = tareas.value.filter((t) => t.id !== id);
  if (config.value.fijada === id) cambiarConfig({ fijada: undefined });
}

/** Guarda el orden que ella elige (arrastrando, con flechas o aceptando la sugerencia). */
export function guardarOrden(ids: string[]) {
  const pos = new Map(ids.map((id, i) => [id, i + 1]));
  const max = ids.length;
  tareas.value = tareas.value.map((t) => ({ ...t, orden: pos.get(t.id) ?? max + t.orden }));
  cambiarConfig({ ordenManual: true });
}

export function registrarTiempo(titulo: string, ms: number) {
  const min = Math.round(ms / 60000);
  if (min >= 2) anotarLogro('tiempo', titulo, `${min} min`);
}

// ---------- Al abrir la app ----------
export function comprobarNuevoDia() {
  const hoy = diaLogico();
  const c = config.value;
  if (c.ultimoDia === hoy) return;
  const deAntes = pendientes.value.filter((t) => t.dia < hoy).length;
  const ayer = !!c.ultimoDia && diasEntre(c.ultimoDia, hoy) === 1;
  cambiarConfig({
    ultimoDia: hoy,
    fijada: undefined,
    minimaDe: undefined,
    avisoDia: c.ultimoDia && deAntes > 0 ? { dia: hoy, cuantas: deAntes, ayer, descartado: false } : undefined,
  });
}

export const necesitaCheckin = () => Date.now() - config.value.ultimoCheckin > 3 * 3600 * 1000;

export function saludoDeHoy(): string {
  const c = config.value;
  const hoy = diaLogico();
  if (c.saludo && c.saludo.dia === hoy && c.saludo.estado === c.estado) return c.saludo.texto;
  const texto = elegirMensaje('inicio_dia').texto;
  queueMicrotask(() => cambiarConfig({ saludo: { dia: hoy, estado: c.estado, texto } }));
  return texto;
}

export function etiquetaDia(t: Tarea): string | undefined {
  const d = diasEntre(t.dia, diaLogico());
  if (d <= 0) return undefined;
  return d === 1 ? 'de ayer' : 'de antes';
}
