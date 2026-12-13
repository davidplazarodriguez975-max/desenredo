import { useEffect, useRef, useState } from 'preact/hooks';
import { ChevronDown, ChevronUp, GripVertical, WandSparkles, Plus } from 'lucide-preact';
import { Cabecera, TRAZO_FINO } from '../componentes/comunes';
import { config, cambiarConfig } from '../almacen';
import { etiquetaDia, guardarOrden, listaOrdenada, tareaActual } from '../logica';
import { abrirHoja } from '../ui';
import { NOMBRE_CATEGORIA, textoFecha, abrirCaptura } from './Ahora';
import type { Tarea } from '../tipos';

const DURACION = { rapida: 'Rápida', corta: 'Corta', larga: 'Larga' };
const ENERGIA = { baja: 'energía baja', media: 'energía media', alta: 'energía alta' };

export function Todas() {
  const lista = listaOrdenada.value;
  const porId = new Map(lista.map((t) => [t.id, t]));
  const [orden, setOrden] = useState<string[] | null>(null);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const ordenRef = useRef<string[]>([]);
  const filas = useRef(new Map<string, HTMLLIElement>());
  const gesto = useRef<{ id: string; x: number; y: number; activo: boolean; timer?: number; tras?: boolean } | null>(null);
  const ids = (orden ?? lista.map((t) => t.id)).filter((id) => porId.has(id));
  ordenRef.current = ids;
  const actual = tareaActual.value?.id;

  const moverA = (y: number) => {
    const g = gesto.current;
    if (!g) return;
    const actualIds = ordenRef.current;
    const desde = actualIds.indexOf(g.id);
    let hasta = desde;
    actualIds.forEach((id, i) => {
      const el = filas.current.get(id);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (y > r.top && y < r.bottom) hasta = i;
    });
    if (hasta !== desde) {
      const copia = [...actualIds];
      copia.splice(desde, 1);
      copia.splice(hasta, 0, g.id);
      ordenRef.current = copia;
      setOrden(copia);
    }
    // Desplaza la pantalla si arrastra cerca de los bordes
    if (y < 90) window.scrollBy(0, -12);
    else if (y > window.innerHeight - 90) window.scrollBy(0, 12);
  };
  const activar = (id: string) => {
    if (!gesto.current || gesto.current.id !== id) return;
    gesto.current.activo = true;
    setArrastrando(id);
    setOrden(ordenRef.current);
  };
  const soltar = () => {
    const g = gesto.current;
    if (!g) return;
    clearTimeout(g.timer);
    if (g.activo) {
      guardarOrden(ordenRef.current);
      g.tras = true; // evita que el toque abra la tarea
      setTimeout(() => (gesto.current = null), 50);
    } else gesto.current = null;
    setArrastrando(null);
    setOrden(null);
  };

  useEffect(() => {
    // Listener no pasivo: así iOS deja parar el scroll mientras se arrastra
    const mover = (e: TouchEvent) => {
      const g = gesto.current;
      if (!g) return;
      const t = e.touches[0];
      if (g.activo) {
        e.preventDefault();
        moverA(t.clientY);
      } else if (Math.hypot(t.clientX - g.x, t.clientY - g.y) > 8) {
        clearTimeout(g.timer);
        gesto.current = null; // era un scroll
      }
    };
    const raton = (e: PointerEvent) => gesto.current?.activo && e.pointerType === 'mouse' && moverA(e.clientY);
    const sueltaRaton = (e: PointerEvent) => e.pointerType === 'mouse' && soltar();
    document.addEventListener('touchmove', mover, { passive: false });
    document.addEventListener('touchend', soltar);
    document.addEventListener('touchcancel', soltar);
    document.addEventListener('pointermove', raton);
    document.addEventListener('pointerup', sueltaRaton);
    return () => {
      document.removeEventListener('touchmove', mover);
      document.removeEventListener('touchend', soltar);
      document.removeEventListener('touchcancel', soltar);
      document.removeEventListener('pointermove', raton);
      document.removeEventListener('pointerup', sueltaRaton);
    };
  }, []);

  const empezarToque = (id: string, e: TouchEvent) => {
    const t = e.touches[0];
    gesto.current = { id, x: t.clientX, y: t.clientY, activo: false, timer: window.setTimeout(() => activar(id), 380) };
  };
  const empezarRaton = (id: string, e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    e.preventDefault();
    gesto.current = { id, x: e.clientX, y: e.clientY, activo: false };
    activar(id);
  };
  const subirBajar = (id: string, d: number) => {
    const copia = [...ids];
    const i = copia.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= copia.length) return;
    [copia[i], copia[j]] = [copia[j], copia[i]];
    guardarOrden(copia);
  };
  const abrirTarea = (t: Tarea) => {
    if (gesto.current?.tras) return;
    abrirHoja({ tipo: 'editar', id: t.id });
  };

  return (
    <main class="pantalla con-fab">
      <Cabecera titulo="Todas" />
      {lista.length > 1 && (
        <button class="btn btn-secundario ancho" onClick={() => abrirHoja({ tipo: 'sugerencia' })}>
          <WandSparkles size={22} strokeWidth={TRAZO_FINO} color="var(--acento)" /> Sugiéreme un orden
        </button>
      )}
      {lista.length === 0 ? (
        <div class="vacio">
          <p class="secundario">No hay nada pendiente.</p>
          <button class="btn btn-primario" onClick={abrirCaptura}><Plus size={22} strokeWidth={2} /> Apuntar algo</button>
        </div>
      ) : (
        <>
          <p class="secundario pequeno" style={{ padding: '0 4px' }}>
            {config.value.ordenManual ? 'En tu orden. ' : 'En el orden que te propongo. '}
            Mantén pulsada una tarea y arrástrala para moverla.
          </p>
          <ul class="lista" aria-label="Tareas pendientes">
            {ids.map((id, i) => {
              const t = porId.get(id)!;
              const etiqueta = etiquetaDia(t);
              const fecha = t.fechaLimite && textoFecha(t.fechaLimite);
              const hechos = t.pasos.filter((p) => p.hecho).length;
              return (
                <li key={id} ref={(el) => {
                  if (el) filas.current.set(id, el);
                  else filas.current.delete(id);
                }}
                  class={'fila-tarea' + (arrastrando === id ? ' arrastrando' : '') + (actual === id ? ' es-ahora' : '')}
                  onTouchStart={(e) => empezarToque(id, e as unknown as TouchEvent)}
                  onContextMenu={(e) => e.preventDefault()}>
                  <span class="asa-arrastre" aria-hidden="true" onPointerDown={(e) => empezarRaton(id, e as unknown as PointerEvent)}>
                    <GripVertical size={20} strokeWidth={TRAZO_FINO} />
                  </span>
                  <button class="cuerpo" onClick={() => abrirTarea(t)}>
                    <div class="nombre">{t.titulo}</div>
                    <div class="meta">
                      {actual === id && <span class="etiqueta acento">Ahora</span>}
                      <span class="etiqueta">{NOMBRE_CATEGORIA[t.categoria]}</span>
                      <span class="etiqueta">{DURACION[t.duracion]} · {ENERGIA[t.energia]}</span>
                      {t.pasos.length > 0 && <span class="etiqueta">{hechos}/{t.pasos.length} pasos</span>}
                      {etiqueta && <span class="etiqueta">{etiqueta}</span>}
                      {fecha && <span class="etiqueta">{fecha}</span>}
                    </div>
                  </button>
                  <div class="flechas">
                    <button class="btn-icono" aria-label={`Subir «${t.titulo}»`} disabled={i === 0} onClick={() => subirBajar(id, -1)}>
                      <ChevronUp size={22} strokeWidth={TRAZO_FINO} />
                    </button>
                    <button class="btn-icono" aria-label={`Bajar «${t.titulo}»`} disabled={i === ids.length - 1} onClick={() => subirBajar(id, 1)}>
                      <ChevronDown size={22} strokeWidth={TRAZO_FINO} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {config.value.ordenManual && (
            <button class="enlace" style={{ alignSelf: 'center' }} onClick={() => cambiarConfig({ ordenManual: false })}>
              Volver al orden automático
            </button>
          )}
        </>
      )}
      <button class="fab" onClick={abrirCaptura} aria-label="Apuntar una tarea"><Plus size={30} strokeWidth={2} /></button>
    </main>
  );
}
