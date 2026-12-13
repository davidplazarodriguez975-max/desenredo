import { useRef, useState } from 'preact/hooks';
import {
  Smile, ListTodo, Timer, Infinity as Infinito, Volume2, Download, Upload, Trash2, RotateCcw, Heart, Plus, ChevronRight, BookOpen,
} from 'lucide-preact';
import { Cabecera, Chips, EditorPasos, Hoja, TRAZO_FINO } from '../componentes/comunes';
import { config, cambiarConfig, exportarDatos, importarDatos, nuevoId, plantillasGuardadas, tareas } from '../almacen';
import { nombreEstado } from '../logica';
import { PLANTILLAS_BASE, todasLasPlantillas } from '../plantillas';
import { abrirHoja, cerrarHoja, ir, toast } from '../ui';
import { OPC_CATEGORIA, OPC_DURACION, OPC_ENERGIA } from './Hojas';
import type { Paso, Plantilla } from '../tipos';

function Interruptor({ on }: { on: boolean }) {
  return <span class={'interruptor' + (on ? ' on' : '')} aria-hidden="true" />;
}

async function exportar() {
  const datos = JSON.stringify(exportarDatos(), null, 2);
  const fecha = new Date().toISOString().slice(0, 10);
  const nombre = `desenredo-copia-${fecha}.json`;
  const archivo = new File([datos], nombre, { type: 'application/json' });
  try {
    // En el iPhone abre el menú de compartir: «Guardar en Archivos»
    if (navigator.canShare?.({ files: [archivo] })) {
      await navigator.share({ files: [archivo], title: 'Copia de Desenredo' });
      return;
    }
  } catch (e) {
    if ((e as DOMException).name === 'AbortError') return;
  }
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function Ajustes() {
  const c = config.value;
  const entrada = useRef<HTMLInputElement>(null);
  const [confirmar, setConfirmar] = useState<'borrar' | 'importar' | null>(null);
  const [pendienteImportar, setPendienteImportar] = useState<unknown>(null);
  const completadas = tareas.value.filter((t) => t.hechaEn || t.dividida).length;

  const leerArchivo = async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try {
      const datos = JSON.parse(await f.text());
      if (datos?.app !== 'desenredo') throw new Error();
      setPendienteImportar(datos);
      setConfirmar('importar');
    } catch {
      toast('Ese archivo no parece una copia de Desenredo');
    }
    (e.target as HTMLInputElement).value = '';
  };

  return (
    <main class="pantalla">
      <Cabecera titulo="Ajustes" />

      <section class="seccion">
        <span class="rotulo">Cómo estás</span>
        <button class="ajuste" onClick={() => ir('checkin')}>
          <Smile size={22} strokeWidth={TRAZO_FINO} /><span class="empuja">Cambiar estado</span><span class="valor">{nombreEstado(c.estado)}</span>
        </button>
      </section>

      <section class="seccion">
        <span class="rotulo">Al empezar una tarea</span>
        <div class="rejilla-2">
          <button class="opcion-hoja" style={{ background: 'var(--superficie)', flexDirection: 'column', alignItems: 'flex-start', gap: '6px' }}
            aria-pressed={c.modo === 'temporizador'} onClick={() => cambiarConfig({ modo: 'temporizador' })}>
            <Timer size={24} strokeWidth={TRAZO_FINO} /> Temporizador
          </button>
          <button class="opcion-hoja" style={{ background: 'var(--superficie)', flexDirection: 'column', alignItems: 'flex-start', gap: '6px' }}
            aria-pressed={c.modo === 'concentracion'} onClick={() => cambiarConfig({ modo: 'concentracion' })}>
            <Infinito size={24} strokeWidth={TRAZO_FINO} /> Concentración
          </button>
        </div>
        <button class="ajuste" aria-pressed={c.sonido} onClick={() => cambiarConfig({ sonido: !c.sonido })}>
          <Volume2 size={22} strokeWidth={TRAZO_FINO} /><span class="empuja">Sonido suave al acabar el tiempo</span><Interruptor on={c.sonido} />
        </button>
        <p class="secundario pequeno" style={{ padding: '0 4px' }}>Se recuerda lo último que elegiste ({c.minutos} min).</p>
      </section>

      <section class="seccion">
        <span class="rotulo">Plantillas de pasos</span>
        <button class="ajuste" onClick={() => ir('plantillas')}>
          <ListTodo size={22} strokeWidth={TRAZO_FINO} /><span class="empuja">Ver y editar plantillas</span><ChevronRight size={20} strokeWidth={TRAZO_FINO} />
        </button>
      </section>

      <section class="seccion">
        <span class="rotulo">Copia de seguridad</span>
        <button class="ajuste" onClick={exportar}>
          <Download size={22} strokeWidth={TRAZO_FINO} />
          <span class="empuja">Exportar copia<span class="valor" style={{ display: 'block' }}>Se guarda en Archivos</span></span>
        </button>
        <button class="ajuste" onClick={() => entrada.current?.click()}>
          <Upload size={22} strokeWidth={TRAZO_FINO} /><span class="empuja">Importar copia</span>
        </button>
        <input ref={entrada} type="file" accept="application/json,.json" class="oculto-visual" onChange={leerArchivo} aria-label="Elegir copia" />
      </section>

      <section class="seccion">
        <span class="rotulo">Limpieza</span>
        <button class="ajuste" disabled={!completadas} onClick={() => setConfirmar('borrar')}>
          <Trash2 size={22} strokeWidth={TRAZO_FINO} /><span class="empuja">Borrar tareas completadas</span><span class="valor">{completadas}</span>
        </button>
        <p class="secundario pequeno" style={{ padding: '0 4px' }}>«Hoy he conseguido» y Mi rincón no se tocan.</p>
      </section>

      <section class="seccion">
        <span class="rotulo">Otros</span>
        <button class="ajuste" onClick={() => (cambiarConfig({ bienvenidaVista: false }), ir('bienvenida'))}>
          <BookOpen size={22} strokeWidth={TRAZO_FINO} /><span class="empuja">Ver la bienvenida otra vez</span>
        </button>
        {c.ordenManual && (
          <button class="ajuste" onClick={() => (cambiarConfig({ ordenManual: false }), toast('Vuelve el orden automático', 'logro'))}>
            <RotateCcw size={22} strokeWidth={TRAZO_FINO} /><span class="empuja">Volver al orden automático</span>
          </button>
        )}
      </section>

      <p class="secundario pequeno centro" style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
        Hecha con <Heart size={14} strokeWidth={TRAZO_FINO} color="var(--acento)" /> por David · Tus datos viven solo en este iPhone
      </p>

      {confirmar === 'borrar' && (
        <Hoja titulo="¿Borrar las completadas?" alCerrar={() => setConfirmar(null)}>
          <p class="secundario">Se quitan {completadas} tareas ya hechas de la lista. Lo que has conseguido y Mi rincón se quedan igual.</p>
          <div class="rejilla-2">
            <button class="btn btn-secundario" onClick={() => setConfirmar(null)}>Cancelar</button>
            <button class="btn btn-primario" onClick={() => {
              tareas.value = tareas.value.filter((t) => !t.hechaEn && !t.dividida);
              setConfirmar(null);
              toast('Hecho', 'logro');
            }}>Borrar</button>
          </div>
        </Hoja>
      )}
      {confirmar === 'importar' && (
        <Hoja titulo="¿Importar esta copia?" alCerrar={() => setConfirmar(null)}>
          <p class="secundario">Sustituye lo que hay ahora en la app por lo que hay en la copia.</p>
          <div class="rejilla-2">
            <button class="btn btn-secundario" onClick={() => setConfirmar(null)}>Cancelar</button>
            <button class="btn btn-primario" onClick={() => {
              const ok = importarDatos(pendienteImportar);
              setConfirmar(null);
              toast(ok ? 'Copia importada' : 'No se pudo importar', ok ? 'logro' : 'info');
            }}>Importar</button>
          </div>
        </Hoja>
      )}
    </main>
  );
}

export function Plantillas() {
  const lista = todasLasPlantillas();
  const editadas = plantillasGuardadas.value.editadas;
  return (
    <main class="pantalla">
      <Cabecera titulo="Plantillas" />
      <button class="btn btn-secundario ancho" onClick={() => abrirHoja({ tipo: 'plantilla' })}>
        <Plus size={22} strokeWidth={TRAZO_FINO} /> Nueva plantilla
      </button>
      <div class="columna" style={{ gap: '10px' }}>
        {lista.map((p) => (
          <button class="ajuste" onClick={() => abrirHoja({ tipo: 'plantilla', id: p.id })}>
            <span class="empuja">
              {p.nombre}
              <span class="valor" style={{ display: 'block' }}>
                {p.pasos.length} pasos{p.propia ? ' · tuya' : editadas[p.id] ? ' · editada' : ''}
              </span>
            </span>
            <ChevronRight size={20} strokeWidth={TRAZO_FINO} />
          </button>
        ))}
      </div>
    </main>
  );
}

export function EditarPlantilla({ id }: { id?: string }) {
  const existente = id ? todasLasPlantillas().find((p) => p.id === id) : undefined;
  const base = id ? PLANTILLAS_BASE.find((p) => p.id === id) : undefined;
  const [p, setP] = useState<Plantilla>(
    existente ?? { id: 'propia-' + nuevoId(), nombre: '', palabras: [], categoria: 'casa', duracion: 'corta', energia: 'media', pasos: [], propia: true },
  );
  const [pasos, setPasos] = useState<Paso[]>(p.pasos.map((texto) => ({ id: nuevoId(), texto, hecho: false })));
  const [palabras, setPalabras] = useState(p.palabras.map((w) => w.replace(/^~/, '')).join(', '));
  const cambiar = (c: Partial<Plantilla>) => setP({ ...p, ...c });
  const guardar = () => {
    if (!p.nombre.trim()) return cerrarHoja();
    const debiles = new Set(p.palabras.filter((w) => w.startsWith('~')).map((w) => w.slice(1)));
    const lista = palabras.split(',').map((w) => w.trim()).filter(Boolean).map((w) => (debiles.has(w) ? '~' + w : w));
    const final: Plantilla = { ...p, nombre: p.nombre.trim(), palabras: lista, pasos: pasos.map((x) => x.texto.trim()).filter(Boolean), minima: p.minima?.trim() || undefined };
    const g = plantillasGuardadas.value;
    if (final.propia) {
      const resto = g.propias.filter((x) => x.id !== final.id);
      plantillasGuardadas.value = { ...g, propias: [final, ...resto] };
    } else {
      plantillasGuardadas.value = { ...g, editadas: { ...g.editadas, [final.id]: final } };
    }
    cerrarHoja();
    toast('Plantilla guardada', 'logro');
  };
  const borrarORestaurar = () => {
    const g = plantillasGuardadas.value;
    if (p.propia) plantillasGuardadas.value = { ...g, propias: g.propias.filter((x) => x.id !== p.id) };
    else {
      const { [p.id]: _, ...resto } = g.editadas;
      plantillasGuardadas.value = { ...g, editadas: resto };
    }
    cerrarHoja();
  };
  return (
    <Hoja completa etiqueta="Editar plantilla">
      <div class="hoja-cabecera">
        <h2>{id ? 'Plantilla' : 'Nueva plantilla'}</h2>
        <button class="btn btn-primario" style={{ minHeight: '48px', padding: '10px 20px', fontSize: '17px' }} onClick={guardar}>Listo</button>
      </div>
      <input class="campo" value={p.nombre} placeholder="Nombre (ej.: Limpiar el coche)" aria-label="Nombre de la plantilla"
        onInput={(e) => cambiar({ nombre: (e.target as HTMLInputElement).value })} />
      <div>
        <label class="etiqueta-campo" for="palabras">Palabras que la activan (separadas por comas)</label>
        <input id="palabras" class="campo" value={palabras} placeholder="coche, aspirar coche" onInput={(e) => setPalabras((e.target as HTMLInputElement).value)} />
      </div>
      <Chips rotulo="Categoría" opciones={OPC_CATEGORIA} valor={p.categoria} alCambiar={(categoria) => cambiar({ categoria })} />
      <Chips rotulo="Duración" opciones={OPC_DURACION} valor={p.duracion} alCambiar={(duracion) => cambiar({ duracion })} />
      <Chips rotulo="Energía" opciones={OPC_ENERGIA} valor={p.energia} alCambiar={(energia) => cambiar({ energia })} />
      <div>
        <label class="etiqueta-campo" for="minima-plantilla">Versión mínima</label>
        <input id="minima-plantilla" class="campo" value={p.minima || ''} onInput={(e) => cambiar({ minima: (e.target as HTMLInputElement).value })} />
      </div>
      <div>
        <span class="etiqueta-campo">Pasos (el primero, ridículamente fácil)</span>
        <EditorPasos pasos={pasos} alCambiar={setPasos} />
      </div>
      {id && (p.propia || (base && plantillasGuardadas.value.editadas[p.id])) && (
        <button class="opcion-hoja" onClick={borrarORestaurar}>
          {p.propia ? <><Trash2 size={22} strokeWidth={TRAZO_FINO} /> Borrar plantilla</> : <><RotateCcw size={22} strokeWidth={TRAZO_FINO} /> Restaurar la original</>}
        </button>
      )}
    </Hoja>
  );
}
