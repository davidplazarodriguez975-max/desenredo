// Carga el contenido de David (contenido-david/). Si no hay nada, la app funciona igual.
import { contenido } from './almacen';
import type { ContenidoDavid, Estado, MensajeDavid, Momento } from './tipos';

const BASE = import.meta.env.BASE_URL + 'contenido-david/';
const MOMENTOS: Momento[] = ['completar', 'bloqueo', 'inicio_dia', 'fin_dia', 'sorpresa'];
const ESTADOS: Estado[] = ['con_pilas', 'normal', 'cansada', 'agobiada', 'de_bajon'];

const limpiar = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/[\s-]+/g, '_');

function estadoDe(s: unknown): Estado | undefined {
  if (typeof s !== 'string') return undefined;
  const e = limpiar(s);
  if (e === 'pilas' || e === 'conpilas') return 'con_pilas';
  if (e === 'bajon' || e === 'debajon') return 'de_bajon';
  return ESTADOS.find((x) => x === e);
}

export function normalizarMensajes(datos: unknown): { bienvenida?: string; mensajes: MensajeDavid[] } {
  const d = (datos && typeof datos === 'object' ? datos : {}) as Record<string, unknown>;
  const bienvenida = typeof d.bienvenida === 'string' && d.bienvenida.trim() ? d.bienvenida.trim() : undefined;
  const lista = Array.isArray(d.mensajes) ? d.mensajes : [];
  const mensajes: MensajeDavid[] = [];
  for (const m of lista) {
    if (!m || typeof m !== 'object') continue;
    const r = m as Record<string, unknown>;
    const texto = typeof r.texto === 'string' ? r.texto.trim() : '';
    const momentoTxt = typeof r.momento === 'string' ? limpiar(r.momento) : '';
    const momento = MOMENTOS.find((x) => x === momentoTxt);
    if (!texto || !momento) continue;
    const brutos = Array.isArray(r.estados) ? r.estados : typeof r.estados === 'string' ? [r.estados] : [];
    const todos = brutos.some((e) => typeof e === 'string' && ['todos', 'todas', 'cualquiera'].includes(limpiar(e)));
    const estados = todos ? [] : (brutos.map(estadoDe).filter(Boolean) as Estado[]);
    mensajes.push({ texto, momento, estados });
  }
  return { bienvenida, mensajes };
}

async function pedirJSON(url: string): Promise<unknown | undefined> {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) return undefined;
    return await r.json();
  } catch {
    return undefined;
  }
}

/** Pide el contenido actualizado. Si no hay conexión, se queda con lo último guardado. */
export async function actualizarContenido() {
  const [indice, mensajes] = await Promise.all([
    pedirJSON(BASE + 'indice.json'),
    pedirJSON(BASE + 'mensajes-david.json'),
  ]);
  if (indice === undefined && mensajes === undefined) return;
  const prev = contenido.value;
  const idx = (indice || {}) as { fotos?: ContenidoDavid['fotos']; audios?: ContenidoDavid['audios']; mensajes?: unknown };
  // El índice ya lleva los mensajes limpios; si no, se usa el JSON original
  const msj = normalizarMensajes(idx.mensajes ?? mensajes ?? {});
  const nuevo: ContenidoDavid = {
    bienvenida: msj.bienvenida,
    mensajes: msj.mensajes,
    fotos: indice !== undefined ? (idx.fotos || []).map((f) => ({ ...f, archivo: BASE + f.archivo })) : prev.fotos,
    audios: indice !== undefined ? (idx.audios || []).map((a) => ({ ...a, archivo: BASE + a.archivo })) : prev.audios,
  };
  contenido.value = nuevo;
  precargar(nuevo);
}

/** Guarda fotos y audios en la caché para que se vean sin conexión. */
async function precargar(c: ContenidoDavid) {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open('contenido-david');
    for (const item of [...c.fotos, ...c.audios]) {
      const ya = await cache.match(item.archivo);
      if (!ya) {
        const r = await fetch(item.archivo);
        if (r.ok) await cache.put(item.archivo, r);
      }
    }
  } catch {
    /* sin conexión: ya se intentará la próxima vez */
  }
}
