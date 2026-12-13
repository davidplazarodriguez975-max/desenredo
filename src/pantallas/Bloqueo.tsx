import { useState } from 'preact/hooks';
import { Dices, Hand, X, Footprints } from 'lucide-preact';
import { Respiracion, TRAZO_FINO } from '../componentes/comunes';
import { config, cambiarConfig } from '../almacen';
import { elegirMensaje, laMasFacil, pasoActual, tareaActual, tresOpciones } from '../logica';
import { PASO_GENERICO } from '../mensajes';
import { iniciarSesion } from '../sesion';
import { irInicio } from '../ui';
import { NOMBRE_CATEGORIA } from './Ahora';
import type { Tarea } from '../tipos';

export function Respirar() {
  const [listo, setListo] = useState(false);
  return (
    <main class="pantalla">
      <div class="cabecera">
        <span class="titulo">Respira</span>
        <button class="btn-icono relleno" onClick={irInicio} aria-label="Cerrar"><X size={22} strokeWidth={TRAZO_FINO} /></button>
      </div>
      <div class="espacio" />
      <Respiracion alTerminar={() => setListo(true)} />
      <p class="secundario centro">Sigue el círculo. Si te despistas, vuelve sin más.</p>
      <div class="espacio" />
      <button class={'btn ancho grande ' + (listo ? 'btn-primario' : 'btn-secundario')} onClick={irInicio}>
        {listo ? 'Seguir' : 'Ya está bien así'}
      </button>
    </main>
  );
}

export function Bloqueo() {
  const [paso, setPaso] = useState(0);
  const [respiracionLista, setRespiracionLista] = useState(false);
  const [frase] = useState(() => elegirMensaje('bloqueo'));
  const [eleccion, setEleccion] = useState<'yo' | 'tu' | null>(null);
  const [elegida] = useState<Tarea | undefined>(() => laMasFacil());
  const t = tareaActual.value;
  const enMinima = !!t && config.value.minimaDe === t.id;
  const primerPaso = t ? (enMinima ? t.minima : pasoActual(t)?.texto) : undefined;
  const generico = PASO_GENERICO[t?.categoria ?? 'otra'];
  const siguiente = () => setPaso(paso + 1);

  const loHago = () =>
    iniciarSesion({ tareaId: t?.id, modo: 'temporizador', minutos: 2, origen: 'bloqueo', paso: primerPaso ?? generico });
  const empezarCon = (x: Tarea) => {
    cambiarConfig({ fijada: x.id, minimaDe: undefined });
    iniciarSesion({ tareaId: x.id, modo: config.value.modo, minutos: config.value.minutos, origen: 'normal' });
  };
  const fijarYVolver = (x: Tarea) => {
    cambiarConfig({ fijada: x.id, minimaDe: undefined });
    irInicio();
  };

  let contenido;
  if (paso === 0) {
    contenido = (
      <>
        <div class="espacio" />
        <Respiracion alTerminar={() => setRespiracionLista(true)} />
        <p class="secundario centro">Un minuto. Inhala 4, mantén 4, suelta 6.</p>
        <div class="espacio" />
        <button class={'btn ancho grande ' + (respiracionLista ? 'btn-primario' : 'btn-secundario')} onClick={siguiente}>Siguiente</button>
      </>
    );
  } else if (paso === 1) {
    contenido = (
      <>
        <div class="espacio" />
        <div>
          <p class="frase">{frase.texto}</p>
          {frase.deDavid && <p class="firma">— David</p>}
        </div>
        <div class="espacio" />
        <button class="btn btn-primario ancho grande" onClick={siguiente}>Siguiente</button>
      </>
    );
  } else if (paso === 2) {
    contenido = (
      <>
        <div class="espacio" />
        <div class="columna" style={{ gap: '16px' }}>
          <span class="etiqueta acento" style={{ alignSelf: 'flex-start' }}><Footprints size={16} strokeWidth={TRAZO_FINO} /> Solo esto</span>
          {t && <p class="secundario">{t.titulo}</p>}
          <p class="frase">{primerPaso ?? generico}</p>
          <p class="secundario">Dos minutos. Si después quieres parar, paras.</p>
        </div>
        <div class="espacio" />
        <button class="btn btn-primario ancho grande" onClick={loHago}>Lo hago</button>
        <button class="btn btn-fantasma ancho" onClick={siguiente}>Siguiente</button>
      </>
    );
  } else if (eleccion === 'tu' && elegida) {
    // «Elige tú por mí»: sin opciones
    const p = pasoActual(elegida);
    contenido = (
      <>
        <div class="espacio" />
        <div class="columna" style={{ gap: '14px' }}>
          <p class="secundario">Te toca esta. Sin pensarlo más:</p>
          <section class="tarjeta tarjeta-ahora">
            <span class="etiqueta acento" style={{ alignSelf: 'flex-start' }}><span class="punto-ahora" /> {NOMBRE_CATEGORIA[elegida.categoria]}</span>
            <h1 class="tarea-titulo">{elegida.titulo}</h1>
            {p && <div class="paso-caja"><span class="rotulo">Empieza por</span><p class="paso-texto">{p.texto}</p></div>}
          </section>
        </div>
        <div class="espacio" />
        <button class="btn btn-primario ancho grande" onClick={() => empezarCon(elegida)}>Empiezo</button>
      </>
    );
  } else if (eleccion === 'yo') {
    const opciones = tresOpciones();
    contenido = (
      <>
        <div class="espacio" style={{ maxHeight: '20px' }} />
        <h2>Elige una. Solo una.</h2>
        <div class="columna">
          {opciones.map((x) => (
            <button class="opcion-hoja" style={{ background: 'var(--superficie)', minHeight: '76px' }} onClick={() => fijarYVolver(x)}>
              <span class="punto-ahora" />
              <span>{x.titulo}<span class="sub">{NOMBRE_CATEGORIA[x.categoria]}{pasoActual(x) ? ` · ${pasoActual(x)!.texto}` : ''}</span></span>
            </button>
          ))}
        </div>
        <div class="espacio" />
      </>
    );
  } else {
    contenido = (
      <>
        <div class="espacio" />
        <h2>¿Lo dejamos en mis manos?</h2>
        <p class="secundario">Sin presión: elige cómo prefieres seguir.</p>
        <div class="espacio" />
        {elegida ? (
          <>
            <button class="btn btn-primario ancho grande" onClick={() => setEleccion('tu')}>
              <Dices size={24} strokeWidth={TRAZO_FINO} /> Elige tú por mí
            </button>
            <button class="btn btn-secundario ancho grande" onClick={() => setEleccion('yo')}>
              <Hand size={24} strokeWidth={TRAZO_FINO} /> Prefiero elegir yo
            </button>
          </>
        ) : (
          <>
            <p class="frase">No hay nada en la lista. Quizá lo que toca ahora es descansar.</p>
            <button class="btn btn-primario ancho grande" onClick={irInicio}>Volver</button>
          </>
        )}
      </>
    );
  }

  return (
    <main class="pantalla">
      <div class="cabecera">
        <div class="puntos-progreso" style={{ paddingLeft: '8px' }} aria-label={`Paso ${Math.min(paso + 1, 4)} de 4`}>
          {[0, 1, 2, 3].map((i) => <span class={i === Math.min(paso, 3) ? 'activo' : i < paso ? 'hecho' : ''} />)}
        </div>
        <button class="btn-icono relleno" onClick={irInicio} aria-label="Salir"><X size={22} strokeWidth={TRAZO_FINO} /></button>
      </div>
      {contenido}
    </main>
  );
}
