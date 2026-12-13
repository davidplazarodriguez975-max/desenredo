export type Estado = 'con_pilas' | 'normal' | 'cansada' | 'agobiada' | 'de_bajon';
export type Tono = 'carinoso' | 'neutro' | 'gracioso' | 'calmante';
export type Momento = 'completar' | 'bloqueo' | 'inicio_dia' | 'fin_dia' | 'sorpresa';
export type Categoria = 'casa' | 'estudios' | 'otra';
export type Duracion = 'rapida' | 'corta' | 'larga';
export type Energia = 'baja' | 'media' | 'alta';
export type Modo = 'temporizador' | 'concentracion';

export interface Paso {
  id: string;
  texto: string;
  hecho: boolean;
}

export interface Tarea {
  id: string;
  titulo: string;
  categoria: Categoria;
  duracion: Duracion;
  energia: Energia;
  fechaLimite?: string; // AAAA-MM-DD
  pasos: Paso[];
  minima?: string; // versión mínima
  creadaEn: number;
  dia: string; // día (lógico) en que se apuntó
  orden: number; // orden manual
  aplazadaEn?: number; // «Ahora no»
  hechaEn?: number;
  hechaComo?: 'entera' | 'minima';
  dividida?: boolean; // se convirtió en tareas más pequeñas
}

export type TipoLogro = 'tarea' | 'minima' | 'paso' | 'dividir' | 'tiempo';

export interface Logro {
  id: string;
  tipo: TipoLogro;
  texto: string;
  detalle?: string;
  en: number;
  dia: string;
}

export interface Plantilla {
  id: string;
  nombre: string;
  palabras: string[];
  categoria: Categoria;
  duracion: Duracion;
  energia: Energia;
  pasos: string[];
  minima?: string;
  propia?: boolean;
}

export interface Sesion {
  tareaId?: string;
  titulo: string;
  paso?: string;
  modo: Modo;
  inicio: number;
  minutos?: number;
  fin?: number; // temporizador: cuándo acaba
  pausadaEn?: number;
  restanteMs?: number; // al pausar
  origen: 'normal' | 'bloqueo';
  minima?: boolean;
}

export interface Config {
  estado: Estado;
  ultimoCheckin: number;
  bienvenidaVista: boolean;
  ordenManual: boolean;
  modo: Modo;
  minutos: number;
  sonido: boolean;
  ultimoDia?: string;
  avisoDia?: { dia: string; cuantas: number; ayer: boolean; descartado: boolean };
  fijada?: string; // tarea elegida a mano para «Ahora»
  minimaDe?: string; // tarea que se está mostrando en versión mínima
  sesion?: Sesion;
  sorteo: { sinPremio: number; vistos: string[]; ciclo: number };
  saludo?: { dia: string; estado: Estado; texto: string };
}

export interface ItemRincon {
  id: string;
  tipo: 'foto' | 'audio' | 'mensaje';
  en: number;
  texto?: string;
  archivo?: string;
  titulo?: string;
  deDavid: boolean;
}

export interface MensajeDavid {
  texto: string;
  estados: Estado[]; // vacío = cualquiera
  momento: Momento;
}

export interface ContenidoDavid {
  bienvenida?: string;
  mensajes: MensajeDavid[];
  fotos: { id: string; archivo: string; titulo?: string }[];
  audios: { id: string; archivo: string; titulo?: string }[];
}

export interface PlantillasGuardadas {
  propias: Plantilla[];
  editadas: Record<string, Plantilla>;
}
