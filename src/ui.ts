// Navegación entre pantallas, hojas, avisos breves y celebraciones.
import { signal } from '@preact/signals';
import type { ItemRincon } from './tipos';

export type Pantalla =
  | 'instalacion' | 'bienvenida' | 'tutorial' | 'checkin' | 'ahora' | 'todas'
  | 'bloqueo' | 'sesion' | 'hoy' | 'rincon' | 'ajustes' | 'plantillas' | 'respirar';

export const pantalla = signal<Pantalla>('ahora');
const historial: Pantalla[] = [];

export function ir(p: Pantalla, { reemplazar = false } = {}) {
  if (!reemplazar && pantalla.value !== p) historial.push(pantalla.value);
  pantalla.value = p;
  window.scrollTo(0, 0);
}
export function volver(porDefecto: Pantalla = 'ahora') {
  pantalla.value = historial.pop() ?? porDefecto;
  window.scrollTo(0, 0);
}
export function irInicio() {
  historial.length = 0;
  pantalla.value = 'ahora';
  window.scrollTo(0, 0);
}

// Hojas (ventanas que salen por encima)
export type Hoja =
  | { tipo: 'captura' }
  | { tipo: 'editar'; id: string; seccion?: 'dividir' | 'minima' }
  | { tipo: 'empezar'; id?: string; minutos?: number; origen?: 'normal' | 'bloqueo'; paso?: string }
  | { tipo: 'mas'; id: string }
  | { tipo: 'sugerencia' }
  | { tipo: 'plantilla'; id?: string };
export const hoja = signal<Hoja | null>(null);
export const abrirHoja = (h: Hoja) => (hoja.value = h);
export const cerrarHoja = () => (hoja.value = null);

// Aviso breve abajo
export const aviso = signal<{ texto: string; tipo: 'logro' | 'info'; id: number } | null>(null);
let temporizadorAviso: number | undefined;
export function toast(texto: string, tipo: 'logro' | 'info' = 'info') {
  aviso.value = { texto, tipo, id: Date.now() };
  clearTimeout(temporizadorAviso);
  temporizadorAviso = window.setTimeout(() => (aviso.value = null), 2600);
}

// Celebración
export interface Celebracion {
  tipo: 'tarea' | 'dividir';
  texto: { texto: string; deDavid: boolean };
  sorpresa?: ItemRincon;
  minima?: boolean;
}
export const celebracion = signal<Celebracion | null>(null);
export const celebrar = (c: Celebracion) => (celebracion.value = c);

// Elemento enfocado para abrir el teclado en iOS dentro del mismo toque
export function prepararTeclado() {
  const el = document.getElementById('foco-teclado') as HTMLInputElement | null;
  el?.focus();
}

export const reduceMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
