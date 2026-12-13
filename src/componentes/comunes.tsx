import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Check, ChevronDown, ChevronUp, Pause, Play, Plus, Trash2, X, ChevronLeft } from 'lucide-preact';
import { TRAZO, PUNTO } from '../logo-trazo';
import { aviso, cerrarHoja, reduceMovimiento, volver } from '../ui';
import { nuevoId } from '../almacen';
import type { Paso } from '../tipos';

export const TRAZO_FINO = 1.75;

// ---------- Hoja (ventana por encima) ----------
export function Hoja(props: {
  titulo?: string;
  completa?: boolean;
  alCerrar?: () => void;
  children: ComponentChildren;
  etiqueta?: string;
}) {
  const cerrar = props.alCerrar ?? cerrarHoja;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  return (
    <>
      {!props.completa && <div class="velo" onClick={cerrar} />}
      <div class={'hoja' + (props.completa ? ' completa' : '')} role="dialog" aria-modal="true" aria-label={props.titulo ?? props.etiqueta}>
        {!props.completa && <div class="asa" />}
        {props.titulo !== undefined && (
          <div class="hoja-cabecera">
            <h2>{props.titulo}</h2>
            <button class="btn-icono relleno" onClick={cerrar} aria-label="Cerrar">
              <X size={22} strokeWidth={TRAZO_FINO} />
            </button>
          </div>
        )}
        {props.children}
      </div>
    </>
  );
}

// ---------- Cabecera con «volver» ----------
export function Cabecera(props: { titulo: string; alVolver?: () => void; derecha?: ComponentChildren }) {
  return (
    <div class="cabecera">
      <button class="btn-icono" onClick={props.alVolver ?? (() => volver())} aria-label="Volver">
        <ChevronLeft size={26} strokeWidth={TRAZO_FINO} />
      </button>
      <div class="titulo">{props.titulo}</div>
      {props.derecha}
    </div>
  );
}

// ---------- Chips ----------
export function Chips<T extends string>(props: {
  rotulo: string;
  opciones: { id: T; nombre: string }[];
  valor: T | undefined;
  alCambiar: (v: T) => void;
}) {
  return (
    <div class="grupo-chips" role="group" aria-label={props.rotulo}>
      <span class="rotulo">{props.rotulo}</span>
      <div class="chips">
        {props.opciones.map((o) => (
          <button type="button" class="chip" aria-pressed={props.valor === o.id} onClick={() => props.alCambiar(o.id)}>
            {o.nombre}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- Disco que se vacía ----------
export function Disco(props: { fraccion: number; terminado?: boolean; children?: ComponentChildren }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, props.fraccion));
  return (
    <div class="disco" role="img" aria-label={props.terminado ? 'Tiempo cumplido' : `Queda un ${Math.round(f * 100)} % del tiempo`}>
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--linea)" stroke-width="7" />
        {/* el «queso» que se va vaciando */}
        <circle cx="50" cy="50" r={r / 2} fill="none"
          stroke={props.terminado ? 'var(--logro-suave)' : 'var(--acento-suave)'} stroke-width={r}
          stroke-dasharray={`${(props.terminado ? 1 : f) * Math.PI * r} ${Math.PI * r}`} />
        <circle cx="50" cy="50" r={r} fill="none"
          stroke={props.terminado ? 'var(--logro)' : 'var(--acento)'} stroke-width="7" stroke-linecap="round"
          stroke-dasharray={`${(props.terminado ? 1 : f) * c} ${c}`} />
      </svg>
      <div class="centro-disco">{props.children}</div>
    </div>
  );
}

// ---------- Logo (el mismo dibujo del icono) ----------
export function Logo(props: { dibujar?: boolean; clase?: string }) {
  const animar = props.dibujar && !reduceMovimiento();
  return (
    <svg class={'logo-grande ' + (animar ? 'dibujar ' : '') + (props.clase ?? '')} viewBox="40 150 420 210" aria-hidden="true">
      <defs>
        <linearGradient id="hilo-logo" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="370" y2="0">
          <stop offset="0" stop-color="#A39DAE" />
          <stop offset="0.6" stop-color="#CFC9D6" />
          <stop offset="1" stop-color="#F2EFF5" />
        </linearGradient>
        <radialGradient id="halo-logo">
          <stop offset="0" stop-color="#FF8A5B" stop-opacity="0.45" />
          <stop offset="1" stop-color="#FF8A5B" stop-opacity="0" />
        </radialGradient>
      </defs>
      <path class="trazo" d={TRAZO} pathLength={1} fill="none" stroke="url(#hilo-logo)" stroke-width="14"
        stroke-linecap="round" stroke-linejoin="round" />
      <g class="punto">
        <circle cx={PUNTO.cx} cy={PUNTO.cy} r="64" fill="url(#halo-logo)" />
        <circle cx={PUNTO.cx} cy={PUNTO.cy} r={PUNTO.r - 4} fill="#FF8A5B" />
      </g>
    </svg>
  );
}

// ---------- Aviso breve ----------
export function Aviso() {
  const a = aviso.value;
  if (!a) return null;
  return (
    <div class={'aviso ' + a.tipo} role="status" key={a.id}>
      {a.tipo === 'logro' && <Check size={20} strokeWidth={2.2} />}
      {a.texto}
    </div>
  );
}

// ---------- Reproductor de audio ----------
const mmss = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
export function Reproductor(props: { archivo: string; titulo?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [fuente, setFuente] = useState<string>();
  const [sonando, setSonando] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  useEffect(() => {
    // Se carga como «blob» para que funcione sin conexión y sin problemas en Safari
    let url: string | undefined;
    let vivo = true;
    (async () => {
      try {
        const cache = 'caches' in window ? await caches.open('contenido-david') : undefined;
        let r = cache ? await cache.match(props.archivo) : undefined;
        if (!r) {
          r = await fetch(props.archivo);
          if (cache && r.ok) await cache.put(props.archivo, r.clone());
        }
        const blob = await r.blob();
        url = URL.createObjectURL(blob);
        if (vivo) setFuente(url);
      } catch {
        if (vivo) setFuente(props.archivo);
      }
    })();
    const el = audio.current;
    return () => {
      vivo = false;
      el?.pause();
      // Se libera un poco después, para no cortar una carga que aún esté en marcha
      if (url) setTimeout(() => URL.revokeObjectURL(url!), 5000);
    };
  }, [props.archivo]);
  const alternar = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };
  const p = dur ? (t / dur) * 100 : 0;
  return (
    <div class="reproductor">
      <audio ref={audio} src={fuente} preload="metadata"
        onPlay={() => setSonando(true)} onPause={() => setSonando(false)} onEnded={() => setSonando(false)}
        onTimeUpdate={(e) => setT((e.target as HTMLAudioElement).currentTime)}
        onLoadedMetadata={(e) => setDur((e.target as HTMLAudioElement).duration)}
        onDurationChange={(e) => setDur((e.target as HTMLAudioElement).duration)} />
      <button class="play" onClick={alternar} aria-label={sonando ? 'Pausa' : 'Reproducir'} disabled={!fuente}>
        {sonando ? <Pause size={24} strokeWidth={2} /> : <Play size={24} strokeWidth={2} style={{ marginLeft: '3px' }} />}
      </button>
      <div class="pista">
        <div class="titulo-audio">{props.titulo || 'Audio de David'}</div>
        <input type="range" min={0} max={dur || 1} step={0.1} value={t} aria-label="Progreso del audio"
          style={{ '--p': p + '%' }}
          onInput={(e) => {
            const v = Number((e.target as HTMLInputElement).value);
            if (audio.current) audio.current.currentTime = v;
            setT(v);
          }} />
        <div class="tiempos"><span>{mmss(t)}</span><span>{mmss(dur)}</span></div>
      </div>
    </div>
  );
}

// ---------- Respiración (inhala 4 · mantén 4 · exhala 6) ----------
const FASES = [
  { nombre: 'Inhala', s: 4, escala: 1 },
  { nombre: 'Mantén', s: 4, escala: 1 },
  { nombre: 'Suelta despacio', s: 6, escala: 0.6 },
];
export const CICLOS_RESPIRACION = 4; // 4 × 14 s ≈ 1 minuto
export function Respiracion(props: { alTerminar?: () => void }) {
  const CICLO = FASES.reduce((a, f) => a + f.s, 0); // 14 s
  const TOTAL = CICLO * CICLOS_RESPIRACION;
  const [seg, setSeg] = useState(0);
  const [listo, setListo] = useState(false);
  const quieto = reduceMovimiento();
  const fin = seg >= TOTAL;
  useEffect(() => {
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setListo(true)));
    const id = window.setInterval(() => setSeg((s) => s + 1), 1000);
    return () => (cancelAnimationFrame(raf), clearInterval(id));
  }, []);
  useEffect(() => {
    if (fin) props.alTerminar?.();
  }, [fin]);
  const enCiclo = seg % CICLO;
  const ciclo = Math.floor(seg / CICLO);
  let fase = 0;
  let acumulado = 0;
  for (let i = 0; i < FASES.length; i++) {
    if (enCiclo < acumulado + FASES[i].s) { fase = i; break; }
    acumulado += FASES[i].s;
  }
  const f = FASES[fase];
  const restante = f.s - (enCiclo - acumulado);
  const escala = !listo ? 0.6 : fin ? 0.8 : f.escala;
  return (
    <div class="respira-zona">
      <div class="respira-circulo" aria-hidden="true"
        style={quieto ? { transform: 'scale(0.85)' } : { transform: `scale(${escala})`, transition: `transform ${fin ? 1 : f.s}s ease-in-out` }}>
        {quieto && !fin && <span class="respira-texto" style={{ fontSize: '40px', fontWeight: 300 }}>{restante}</span>}
      </div>
      <div class="respira-texto" aria-live="polite">{fin ? 'Muy bien. Ya está.' : f.nombre}</div>
      <div class="puntos-progreso" aria-label={`Respiración ${Math.min(ciclo + 1, CICLOS_RESPIRACION)} de ${CICLOS_RESPIRACION}`}>
        {Array.from({ length: CICLOS_RESPIRACION }, (_, i) => (
          <span class={i < ciclo ? 'hecho' : i === ciclo && !fin ? 'activo' : ''} />
        ))}
      </div>
    </div>
  );
}

// ---------- Editor de pasos ----------
export function EditorPasos(props: { pasos: Paso[]; alCambiar: (p: Paso[]) => void }) {
  const [nuevo, setNuevo] = useState('');
  const { pasos, alCambiar } = props;
  const mover = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= pasos.length) return;
    const copia = [...pasos];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    alCambiar(copia);
  };
  const anadir = () => {
    if (!nuevo.trim()) return;
    alCambiar([...pasos, { id: nuevoId(), texto: nuevo.trim(), hecho: false }]);
    setNuevo('');
  };
  return (
    <div class="editor-pasos">
      {pasos.map((p, i) => (
        <div class={'editor-paso' + (p.hecho ? ' hecho' : '')} key={p.id}>
          <input class="campo" value={p.texto} aria-label={`Paso ${i + 1}`}
            onInput={(e) => alCambiar(pasos.map((x) => (x.id === p.id ? { ...x, texto: (e.target as HTMLInputElement).value } : x)))} />
          <div class="columna" style={{ gap: 0 }}>
            <button type="button" class="btn-icono" style={{ height: '26px', minHeight: '26px' }} onClick={() => mover(i, -1)} aria-label="Subir paso"><ChevronUp size={20} strokeWidth={TRAZO_FINO} /></button>
            <button type="button" class="btn-icono" style={{ height: '26px', minHeight: '26px' }} onClick={() => mover(i, 1)} aria-label="Bajar paso"><ChevronDown size={20} strokeWidth={TRAZO_FINO} /></button>
          </div>
          <button type="button" class="btn-icono" onClick={() => alCambiar(pasos.filter((x) => x.id !== p.id))} aria-label="Quitar paso">
            <Trash2 size={20} strokeWidth={TRAZO_FINO} />
          </button>
        </div>
      ))}
      <div class="editor-paso">
        <input class="campo" value={nuevo} placeholder="Añadir un paso…" aria-label="Nuevo paso"
          onInput={(e) => setNuevo((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), anadir())} />
        <button type="button" class="btn-icono relleno" onClick={anadir} aria-label="Añadir paso"><Plus size={22} strokeWidth={TRAZO_FINO} /></button>
      </div>
    </div>
  );
}
