import { useEffect, useRef, useState } from 'preact/hooks';
import { Check, Pause, Play, X, Clock } from 'lucide-preact';
import { Disco, Hoja, TRAZO_FINO } from '../componentes/comunes';
import { config, cambiarConfig, tareas } from '../almacen';
import { anotarLogro, marcarHecho, pasoActual } from '../logica';
import { sonarAviso } from '../sonido';
import { terminarSesion, tiempoTrabajado } from '../sesion';
import { irInicio, reduceMovimiento, toast } from '../ui';

/** Mantiene la pantalla encendida mientras dure la sesión (si el iPhone lo permite). */
function usePantallaEncendida() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const pedir = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen');
      } catch {
        /* no disponible: no pasa nada */
      }
    };
    pedir();
    const alVolver = () => document.visibilityState === 'visible' && pedir();
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      document.removeEventListener('visibilitychange', alVolver);
      lock?.release().catch(() => {});
    };
  }, []);
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function Sesion() {
  const s = config.value.sesion;
  const [ahora, setAhora] = useState(Date.now());
  const [verTiempo, setVerTiempo] = useState(false);
  const [elegir, setElegir] = useState(false);
  const avisado = useRef(false);
  usePantallaEncendida();
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const restante = s?.modo === 'temporizador' ? (s.pausadaEn ? s.restanteMs ?? 0 : (s.fin ?? 0) - ahora) : 0;
  const terminado = s?.modo === 'temporizador' && restante <= 0;
  useEffect(() => {
    if (terminado && !avisado.current) {
      avisado.current = true;
      if (config.value.sonido) sonarAviso();
    }
    if (!terminado) avisado.current = false;
  }, [terminado]);

  if (!s) {
    queueMicrotask(irInicio);
    return null;
  }
  const t = s.tareaId ? tareas.value.find((x) => x.id === s.tareaId && !x.hechaEn) : undefined;

  const salir = () => {
    terminarSesion();
    irInicio();
  };
  const hecho = (que?: 'paso' | 'entera') => {
    setElegir(false);
    terminarSesion();
    irInicio();
    if (!t) {
      anotarLogro('paso', s.paso || s.titulo);
      toast('Hecho. Eso ya es empezar', 'logro');
      return;
    }
    const enMinima = config.value.minimaDe === t.id;
    const pasoReal = pasoActual(t);
    if (s.origen === 'bloqueo' && !enMinima && (!pasoReal || pasoReal.texto !== s.paso)) {
      // Era el micro-paso genérico: cuenta como empezar, no como terminar la tarea
      anotarLogro('paso', s.paso || 'Empezar', t.titulo);
      toast('Hecho. Eso ya es empezar', 'logro');
      return;
    }
    marcarHecho(t, { entera: que === 'entera' });
  };
  const alTerminar = () => {
    const quedan = t ? t.pasos.filter((p) => !p.hecho).length : 0;
    if (t && config.value.minimaDe !== t.id && quedan > 1 && s.origen === 'normal') setElegir(true);
    else hecho();
  };
  const pausar = () =>
    cambiarConfig({ sesion: s.pausadaEn ? { ...s, pausadaEn: undefined, fin: Date.now() + (s.restanteMs ?? 0) } : { ...s, pausadaEn: Date.now(), restanteMs: restante } });
  const masCinco = () => {
    avisado.current = false;
    cambiarConfig({ sesion: { ...s, minutos: (s.minutos ?? 0) + 5, fin: Date.now() + 5 * 60000, pausadaEn: undefined } });
  };

  const total = (s.minutos ?? 1) * 60000;
  return (
    <main class="pantalla">
      <div class="cabecera">
        <span class="titulo secundario" style={{ fontWeight: 500, fontSize: '17px' }}>
          {s.modo === 'temporizador' ? 'Temporizador' : 'Concentración'}
        </span>
        <button class="btn-icono relleno" onClick={salir} aria-label="Salir"><X size={22} strokeWidth={TRAZO_FINO} /></button>
      </div>
      <div class="columna" style={{ gap: '8px' }}>
        <p class="secundario">{s.titulo}</p>
        {s.paso && <p class="frase" style={s.minima ? { color: 'var(--logro)' } : {}}>{s.paso}</p>}
      </div>
      <div class="espacio" />

      {s.modo === 'temporizador' ? (
        <>
          <Disco fraccion={restante / total} terminado={terminado}>
            {terminado ? (
              <>
                <Check size={44} strokeWidth={2} color="var(--logro)" />
                <span class="estado-tiempo" style={{ color: 'var(--texto)' }}>Tiempo cumplido</span>
              </>
            ) : (
              <>
                <span class="tiempo">{mmss(restante)}</span>
                <span class="estado-tiempo">{s.pausadaEn ? 'En pausa' : `de ${s.minutos} min`}</span>
              </>
            )}
          </Disco>
          <div class="espacio" />
          {terminado ? (
            <>
              <p class="centro secundario" role="status">Tiempo. ¿Sigues un poco más o lo das por hecho?</p>
              <div class="rejilla-2">
                <button class="btn btn-secundario grande" onClick={masCinco}>+5 min</button>
                <button class="btn btn-logro grande" onClick={alTerminar}><Check size={22} strokeWidth={2.2} /> Hecho</button>
              </div>
              <button class="enlace" style={{ alignSelf: 'center' }} onClick={salir}>Paro aquí por ahora</button>
            </>
          ) : (
            <div class="rejilla-2">
              <button class="btn btn-secundario grande" onClick={pausar}>
                {s.pausadaEn ? <><Play size={22} strokeWidth={TRAZO_FINO} /> Seguir</> : <><Pause size={22} strokeWidth={TRAZO_FINO} /> Pausa</>}
              </button>
              <button class="btn btn-logro-contorno grande" onClick={alTerminar}><Check size={22} strokeWidth={2.2} /> Ya está</button>
            </div>
          )}
        </>
      ) : (
        <>
          <div class={'foco-luz' + (reduceMovimiento() ? '' : ' anima')} aria-hidden="true" />
          <div class="espacio" />
          {verTiempo && <p class="centro secundario" role="status">Llevas {Math.max(1, Math.round(tiempoTrabajado(s, ahora) / 60000))} min</p>}
          <button class="btn btn-logro ancho grande" onClick={alTerminar}><Check size={22} strokeWidth={2.2} /> Terminé</button>
          <div class="fila" style={{ justifyContent: 'space-between' }}>
            <button class="enlace" onClick={() => setVerTiempo(!verTiempo)}>
              <Clock size={16} strokeWidth={TRAZO_FINO} style={{ verticalAlign: '-2px' }} /> {verTiempo ? 'Ocultar tiempo' : '¿Cuánto llevo?'}
            </button>
            <button class="enlace" onClick={salir}>Paro aquí</button>
          </div>
        </>
      )}

      {elegir && t && (
        <Hoja titulo="¿Qué has terminado?" alCerrar={() => setElegir(false)}>
          <div class="columna">
            <button class="opcion-hoja" onClick={() => hecho('paso')}>
              <Check size={22} strokeWidth={TRAZO_FINO} />
              <span>Este paso<span class="sub">{pasoActual(t)?.texto}</span></span>
            </button>
            <button class="opcion-hoja" onClick={() => hecho('entera')}>
              <Check size={22} strokeWidth={TRAZO_FINO} />
              <span>La tarea entera<span class="sub">{t.titulo}</span></span>
            </button>
          </div>
        </Hoja>
      )}
    </main>
  );
}
