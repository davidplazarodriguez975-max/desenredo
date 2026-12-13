import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  Check, Timer, Infinity as Infinito, Minus, Plus, Pencil, Scissors, Feather, Trash2, CircleCheck, WandSparkles,
  BookmarkPlus, Calendar, Target, X,
} from 'lucide-preact';
import { Chips, EditorPasos, Hoja, TRAZO_FINO } from '../componentes/comunes';
import { cambiarConfig, cambiarTarea, config, nuevoId, plantillasGuardadas, tareas } from '../almacen';
import {
  borrarTarea, diaLogico, dividir, encaja, guardarOrden, marcarHecho, ordenSugerido, pasoActual, pendientes, siguienteOrden,
} from '../logica';
import { buscarPlantilla, normalizar } from '../plantillas';
import { iniciarSesion } from '../sesion';
import { cerrarHoja, hoja, ir, toast, type Hoja as TipoHoja } from '../ui';
import { NOMBRE_CATEGORIA } from './Ahora';
import { EditarPlantilla } from './Ajustes';
import type { Categoria, Duracion, Energia, Modo, Paso, Plantilla, Tarea } from '../tipos';

export const OPC_CATEGORIA: { id: Categoria; nombre: string }[] = [
  { id: 'casa', nombre: 'Casa' }, { id: 'estudios', nombre: 'Estudios' }, { id: 'otra', nombre: 'Otra' },
];
export const OPC_DURACION: { id: Duracion; nombre: string }[] = [
  { id: 'rapida', nombre: 'Rápida ≤5 min' }, { id: 'corta', nombre: 'Corta ~15 min' }, { id: 'larga', nombre: 'Larga 30+ min' },
];
export const OPC_ENERGIA: { id: Energia; nombre: string }[] = [
  { id: 'baja', nombre: 'Baja' }, { id: 'media', nombre: 'Media' }, { id: 'alta', nombre: 'Alta' },
];
const pasosDe = (textos: string[]): Paso[] => textos.map((texto) => ({ id: nuevoId(), texto, hecho: false }));

// ---------- Captura rápida ----------
function Captura() {
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState('');
  const [cat, setCat] = useState<Categoria | undefined>();
  const [dur, setDur] = useState<Duracion>('corta');
  const [en, setEn] = useState<Energia>('media');
  const [fecha, setFecha] = useState('');
  const [verFecha, setVerFecha] = useState(false);
  const [minima, setMinima] = useState('');
  const [verMinima, setVerMinima] = useState(false);
  const [usada, setUsada] = useState<Plantilla | null>(null);
  const [apuntadas, setApuntadas] = useState<string[]>([]);
  const sugerida = useMemo(() => buscarPlantilla(texto), [texto]);
  const categoria = cat ?? usada?.categoria ?? sugerida?.categoria ?? 'otra';

  useEffect(() => {
    campo.current?.focus();
  }, []);
  // Si cambia el texto y ya no encaja con la plantilla usada, se quita
  useEffect(() => {
    if (usada && sugerida?.id !== usada.id && !texto.trim()) setUsada(null);
  }, [texto]);

  const usar = (p: Plantilla) => {
    setUsada(p);
    setDur(p.duracion);
    setEn(p.energia);
    if (p.minima) {
      setMinima(p.minima);
      setVerMinima(true);
    }
  };
  const quitar = () => {
    setUsada(null);
    if (minima === usada?.minima) {
      setMinima('');
      setVerMinima(false);
    }
  };

  const apuntar = (e?: Event) => {
    e?.preventDefault();
    const titulo = texto.trim();
    if (!titulo) return;
    const t: Tarea = {
      id: nuevoId(), titulo, categoria, duracion: dur, energia: en,
      fechaLimite: verFecha && fecha ? fecha : undefined,
      pasos: usada ? pasosDe(usada.pasos) : [],
      minima: minima.trim() || undefined,
      creadaEn: Date.now(), dia: diaLogico(), orden: siguienteOrden(),
    };
    tareas.value = [...tareas.value, t];
    setApuntadas([titulo, ...apuntadas]);
    setTexto(''); setCat(undefined); setDur('corta'); setEn('media'); setFecha(''); setVerFecha(false);
    setMinima(''); setVerMinima(false); setUsada(null);
    campo.current?.focus();
  };

  return (
    <Hoja completa etiqueta="Apuntar">
      <div class="hoja-cabecera">
        <h2>Apuntar</h2>
        <button class="btn btn-secundario" style={{ minHeight: '48px', padding: '10px 18px', fontSize: '17px' }} onClick={cerrarHoja}>
          {apuntadas.length ? 'Listo' : 'Cerrar'}
        </button>
      </div>
      <form onSubmit={apuntar} class="columna" style={{ gap: '14px' }}>
        <input ref={campo} class="campo" value={texto} placeholder="¿Qué tienes en la cabeza?" enterKeyHint="done"
          aria-label="Tarea" autoComplete="off" autoCapitalize="sentences"
          onInput={(e) => setTexto((e.target as HTMLInputElement).value)} />
        {usada ? (
          <button type="button" class="sugerencia-plantilla usada" onClick={quitar}>
            <Check size={20} strokeWidth={2} />
            <span class="empuja">Con los pasos de «{usada.nombre}» ({usada.pasos.length})</span>
            <X size={18} strokeWidth={TRAZO_FINO} />
          </button>
        ) : (
          sugerida && (
            <button type="button" class="sugerencia-plantilla" onClick={() => usar(sugerida)}>
              <WandSparkles size={20} strokeWidth={TRAZO_FINO} />
              <span>¿Usar pasos de «{sugerida.nombre}»?</span>
            </button>
          )
        )}
        <button type="submit" class="btn btn-primario ancho grande" disabled={!texto.trim()}>Apuntar</button>
      </form>
      {apuntadas.length > 0 && (
        <div class="columna" style={{ gap: '6px' }} aria-live="polite">
          {apuntadas.slice(0, 3).map((a) => (
            <p class="secundario" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <Check size={18} strokeWidth={2} color="var(--logro)" /> {a}
            </p>
          ))}
          <p class="secundario pequeno">Puedes seguir apuntando. Cuando acabes, toca «Listo».</p>
        </div>
      )}
      <div class="columna" style={{ gap: '16px', marginTop: '4px' }}>
        <p class="secundario pequeno">Opcional. Si no tocas nada, ya va bien así.</p>
        <Chips rotulo="Categoría" opciones={OPC_CATEGORIA} valor={categoria} alCambiar={setCat} />
        <Chips rotulo="Duración" opciones={OPC_DURACION} valor={dur} alCambiar={setDur} />
        <Chips rotulo="Energía" opciones={OPC_ENERGIA} valor={en} alCambiar={setEn} />
        <div class="chips">
          <button type="button" class="chip" aria-pressed={verFecha} onClick={() => setVerFecha(!verFecha)}>
            <Calendar size={18} strokeWidth={TRAZO_FINO} /> Fecha límite
          </button>
          <button type="button" class="chip" aria-pressed={verMinima} onClick={() => setVerMinima(!verMinima)}>
            <Feather size={18} strokeWidth={TRAZO_FINO} /> Versión mínima
          </button>
        </div>
        {verFecha && (
          <input type="date" class="campo" value={fecha} aria-label="Fecha límite" onInput={(e) => setFecha((e.target as HTMLInputElement).value)} />
        )}
        {verMinima && (
          <input class="campo" value={minima} placeholder="Ej.: 10 minutos con el esquema" aria-label="Versión mínima"
            onInput={(e) => setMinima((e.target as HTMLInputElement).value)} />
        )}
      </div>
    </Hoja>
  );
}

// ---------- Editar tarea (y dividir) ----------
function EditarTarea({ id, seccion }: { id: string; seccion?: 'dividir' | 'minima' }) {
  const original = tareas.value.find((t) => t.id === id);
  const [b, setB] = useState<Tarea | undefined>(original);
  const [modoDividir, setModoDividir] = useState(seccion === 'dividir');
  const [trozos, setTrozos] = useState<string[]>(['', '']);
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  const minimaRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (seccion === 'minima') minimaRef.current?.focus();
  }, []);
  if (!original || !b) return null;
  const cambiar = (c: Partial<Tarea>) => setB({ ...b, ...c });
  const guardar = () => {
    if (b.titulo.trim()) cambiarTarea(id, { ...b, titulo: b.titulo.trim(), minima: b.minima?.trim() || undefined, pasos: b.pasos.filter((p) => p.texto.trim()) });
    cerrarHoja();
  };
  const guardarPlantilla = () => {
    const p: Plantilla = {
      id: 'propia-' + nuevoId(), nombre: b.titulo.trim(), propia: true,
      palabras: normalizar(b.titulo).split(' ').filter((w) => w.length > 3).slice(0, 3),
      categoria: b.categoria, duracion: b.duracion, energia: b.energia,
      pasos: b.pasos.map((x) => x.texto).filter(Boolean), minima: b.minima,
    };
    plantillasGuardadas.value = { ...plantillasGuardadas.value, propias: [p, ...plantillasGuardadas.value.propias] };
    toast('Guardada como plantilla', 'logro');
  };

  if (modoDividir) {
    const pendientesPasos = b.pasos.filter((p) => !p.hecho);
    return (
      <Hoja completa etiqueta="Dividir">
        <div class="hoja-cabecera">
          <h2>Dividir en trozos</h2>
          <button class="btn-icono relleno" aria-label="Cerrar" onClick={() => (seccion === 'dividir' ? cerrarHoja() : setModoDividir(false))}>
            <X size={22} strokeWidth={TRAZO_FINO} />
          </button>
        </div>
        <p class="secundario">«{b.titulo}» en tareas más pequeñas. Cada trozo será una tarea. <strong style={{ color: 'var(--logro)' }}>Dividir también es avanzar.</strong></p>
        {pendientesPasos.length >= 2 && (
          <button class="sugerencia-plantilla" onClick={() => setTrozos(pendientesPasos.map((p) => p.texto))}>
            <WandSparkles size={20} strokeWidth={TRAZO_FINO} /> Usar sus pasos como trozos
          </button>
        )}
        <div class="columna" style={{ gap: '8px' }}>
          {trozos.map((tz, i) => (
            <div class="editor-paso">
              <input class="campo" value={tz} placeholder={`Trozo ${i + 1}`} aria-label={`Trozo ${i + 1}`}
                onInput={(e) => setTrozos(trozos.map((x, j) => (j === i ? (e.target as HTMLInputElement).value : x)))} />
              {trozos.length > 2 && (
                <button class="btn-icono" aria-label="Quitar trozo" onClick={() => setTrozos(trozos.filter((_, j) => j !== i))}>
                  <Trash2 size={20} strokeWidth={TRAZO_FINO} />
                </button>
              )}
            </div>
          ))}
          <button class="btn btn-fantasma" onClick={() => setTrozos([...trozos, ''])}><Plus size={20} strokeWidth={TRAZO_FINO} /> Otro trozo</button>
        </div>
        <button class="btn btn-primario ancho grande" disabled={trozos.filter((x) => x.trim()).length < 2}
          onClick={() => (dividir(original, trozos), cerrarHoja())}>
          <Scissors size={22} strokeWidth={TRAZO_FINO} /> Dividir
        </button>
      </Hoja>
    );
  }

  return (
    <Hoja completa etiqueta="Editar tarea">
      <div class="hoja-cabecera">
        <h2>Editar</h2>
        <button class="btn btn-primario" style={{ minHeight: '48px', padding: '10px 20px', fontSize: '17px' }} onClick={guardar}>Listo</button>
      </div>
      <input class="campo" value={b.titulo} aria-label="Nombre de la tarea" onInput={(e) => cambiar({ titulo: (e.target as HTMLInputElement).value })} />
      <Chips rotulo="Categoría" opciones={OPC_CATEGORIA} valor={b.categoria} alCambiar={(categoria) => cambiar({ categoria })} />
      <Chips rotulo="Duración" opciones={OPC_DURACION} valor={b.duracion} alCambiar={(duracion) => cambiar({ duracion })} />
      <Chips rotulo="Energía" opciones={OPC_ENERGIA} valor={b.energia} alCambiar={(energia) => cambiar({ energia })} />
      <div>
        <label class="etiqueta-campo" for="fecha-editar">Fecha límite (opcional)</label>
        <div class="editor-paso">
          <input id="fecha-editar" type="date" class="campo" value={b.fechaLimite || ''} onInput={(e) => cambiar({ fechaLimite: (e.target as HTMLInputElement).value || undefined })} />
          {b.fechaLimite && <button class="btn-icono" aria-label="Quitar fecha" onClick={() => cambiar({ fechaLimite: undefined })}><X size={20} strokeWidth={TRAZO_FINO} /></button>}
        </div>
      </div>
      <div>
        <label class="etiqueta-campo" for="minima-editar">Versión mínima (cuenta como hecha)</label>
        <input id="minima-editar" ref={minimaRef} class="campo" value={b.minima || ''} placeholder="Ej.: 10 minutos con el esquema"
          onInput={(e) => cambiar({ minima: (e.target as HTMLInputElement).value })} />
      </div>
      <div>
        <span class="etiqueta-campo">Pasos (solo verás el siguiente)</span>
        <EditorPasos pasos={b.pasos} alCambiar={(pasos) => cambiar({ pasos })} />
      </div>
      <div class="columna" style={{ gap: '10px', marginTop: '8px' }}>
        <button class="opcion-hoja" onClick={() => setModoDividir(true)}><Scissors size={22} strokeWidth={TRAZO_FINO} /> Dividir en tareas más pequeñas</button>
        {b.pasos.length > 0 && <button class="opcion-hoja" onClick={guardarPlantilla}><BookmarkPlus size={22} strokeWidth={TRAZO_FINO} /> Guardar los pasos como plantilla</button>}
        <button class="opcion-hoja" onClick={() => (guardar(), cambiarConfig({ fijada: id }), ir('ahora'))}><Target size={22} strokeWidth={TRAZO_FINO} /> Hacerla ahora</button>
        <button class="opcion-hoja" onClick={() => (confirmarBorrar ? (borrarTarea(id), cerrarHoja()) : setConfirmarBorrar(true))}>
          <Trash2 size={22} strokeWidth={TRAZO_FINO} /> {confirmarBorrar ? 'Toca otra vez para borrarla' : 'Borrar tarea'}
        </button>
      </div>
    </Hoja>
  );
}

// ---------- Más opciones (desde «Ahora») ----------
function Mas({ id }: { id: string }) {
  const t = tareas.value.find((x) => x.id === id);
  const [confirmar, setConfirmar] = useState(false);
  if (!t) return null;
  const quedan = t.pasos.filter((p) => !p.hecho).length;
  return (
    <Hoja titulo={t.titulo}>
      <div class="columna" style={{ gap: '10px' }}>
        <button class="opcion-hoja" onClick={() => abrir({ tipo: 'editar', id })}><Pencil size={22} strokeWidth={TRAZO_FINO} /> Editar tarea y pasos</button>
        <button class="opcion-hoja" onClick={() => abrir({ tipo: 'editar', id, seccion: 'dividir' })}>
          <Scissors size={22} strokeWidth={TRAZO_FINO} />
          <span>Dividir en más pequeñas<span class="sub">También cuenta como avanzar</span></span>
        </button>
        <button class="opcion-hoja" onClick={() => abrir({ tipo: 'editar', id, seccion: 'minima' })}>
          <Feather size={22} strokeWidth={TRAZO_FINO} />
          <span>{t.minima ? 'Cambiar la versión mínima' : 'Ponerle una versión mínima'}<span class="sub">Hacerla cuenta como hecha</span></span>
        </button>
        {quedan > 1 && (
          <button class="opcion-hoja" onClick={() => (cerrarHoja(), marcarHecho(t, { entera: true }))}>
            <CircleCheck size={22} strokeWidth={TRAZO_FINO} /> Marcar la tarea entera como hecha
          </button>
        )}
        <button class="opcion-hoja" onClick={() => (confirmar ? (borrarTarea(id), cerrarHoja()) : setConfirmar(true))}>
          <Trash2 size={22} strokeWidth={TRAZO_FINO} /> {confirmar ? 'Toca otra vez para borrarla' : 'Borrar'}
        </button>
      </div>
    </Hoja>
  );
}
const abrir = (h: TipoHoja) => (hoja.value = h);

// ---------- Empezar: temporizador o concentración ----------
const ATAJOS = [5, 10, 15, 25];
function Empezar({ id, origen = 'normal', minutos: m0, paso }: { id?: string; origen?: 'normal' | 'bloqueo'; minutos?: number; paso?: string }) {
  const c = config.value;
  const [modo, setModo] = useState<Modo>(c.modo);
  const [minutos, setMinutos] = useState<number>(m0 ?? c.minutos);
  const t = id ? tareas.value.find((x) => x.id === id) : undefined;
  return (
    <Hoja titulo="¿Cómo quieres hacerlo?">
      {t && <p class="secundario" style={{ marginTop: '-10px' }}>{t.titulo}{pasoActual(t) && c.minimaDe !== t.id ? ` · ${pasoActual(t)!.texto}` : ''}</p>}
      <div class="columna" style={{ gap: '10px' }}>
        <button class="opcion-hoja" aria-pressed={modo === 'temporizador'} onClick={() => setModo('temporizador')}>
          <Timer size={26} strokeWidth={TRAZO_FINO} />
          <span>Temporizador<span class="sub">Un disco que se va vaciando</span></span>
        </button>
        <button class="opcion-hoja" aria-pressed={modo === 'concentracion'} onClick={() => setModo('concentracion')}>
          <Infinito size={26} strokeWidth={TRAZO_FINO} />
          <span>Modo concentración<span class="sub">Sin cuenta atrás ni números</span></span>
        </button>
      </div>
      {modo === 'temporizador' && (
        <div class="columna" style={{ gap: '14px' }}>
          <div class="chips" role="group" aria-label="Minutos" style={{ justifyContent: 'center' }}>
            {ATAJOS.map((n) => (
              <button class="chip" aria-pressed={minutos === n} onClick={() => setMinutos(n)} style={{ minWidth: '64px', justifyContent: 'center' }}>{n} min</button>
            ))}
          </div>
          <div class="minutos-ajuste">
            <button class="btn-icono relleno" aria-label="Un minuto menos" onClick={() => setMinutos(Math.max(1, minutos - 1))}><Minus size={22} strokeWidth={TRAZO_FINO} /></button>
            <span class="valor" aria-live="polite">{minutos} min</span>
            <button class="btn-icono relleno" aria-label="Un minuto más" onClick={() => setMinutos(Math.min(180, minutos + 1))}><Plus size={22} strokeWidth={TRAZO_FINO} /></button>
          </div>
        </div>
      )}
      <button class="btn btn-primario ancho grande" onClick={() => (cerrarHoja(), iniciarSesion({ tareaId: id, modo, minutos, origen, paso }))}>
        Empezar
      </button>
    </Hoja>
  );
}

// ---------- Sugerencia de orden ----------
function Sugerencia() {
  const e = config.value.estado;
  const lista = ordenSugerido(pendientes.value, e);
  const encajan = lista.filter((t) => encaja(t, e));
  const resto = lista.filter((t) => !encaja(t, e));
  return (
    <Hoja titulo="Te propongo este orden">
      <p class="secundario" style={{ marginTop: '-10px' }}>Primero lo que encaja con cómo estás, lo que tiene fecha y lo más rápido. Tú decides.</p>
      <ol class="lista">
        {encajan.map((t, i) => (
          <li class="fila-tarea" style={{ minHeight: '56px', background: 'var(--fondo)' }}>
            <span class="secundario" style={{ width: '28px' }}>{i + 1}</span>
            <span class="nombre empuja">{t.titulo}</span>
            <span class="etiqueta">{NOMBRE_CATEGORIA[t.categoria]}</span>
          </li>
        ))}
      </ol>
      {resto.length > 0 && (
        <>
          <p class="separador">Para cuando tengas más energía</p>
          <ol class="lista" start={encajan.length + 1}>
            {resto.map((t, i) => (
              <li class="fila-tarea" style={{ minHeight: '56px', background: 'var(--fondo)', opacity: 0.75 }}>
                <span class="secundario" style={{ width: '28px' }}>{encajan.length + i + 1}</span>
                <span class="nombre empuja">{t.titulo}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <div class="rejilla-2">
        <button class="btn btn-secundario" onClick={cerrarHoja}>Descartar</button>
        <button class="btn btn-primario" onClick={() => (guardarOrden(lista.map((t) => t.id)), cerrarHoja(), toast('Orden guardado', 'logro'))}>Aceptar</button>
      </div>
    </Hoja>
  );
}

export function Hojas() {
  const h = hoja.value;
  if (!h) return null;
  switch (h.tipo) {
    case 'captura': return <Captura />;
    case 'editar': return <EditarTarea key={h.id + (h.seccion || '')} id={h.id} seccion={h.seccion} />;
    case 'mas': return <Mas id={h.id} />;
    case 'empezar': return <Empezar id={h.id} origen={h.origen} minutos={h.minutos} paso={h.paso} />;
    case 'sugerencia': return <Sugerencia />;
    case 'plantilla': return <EditarPlantilla key={h.id || 'nueva'} id={h.id} />;
    default: return null;
  }
}
