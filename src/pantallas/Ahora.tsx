import { useEffect, useState } from 'preact/hooks';
import { Check, Ellipsis, Gift, Settings, Sparkles, Wind, X, Plus, Feather, Moon, Home, BookOpen, Shapes } from 'lucide-preact';
import { config, cambiarConfig } from '../almacen';
import {
  aplazar, cola, etiquetaDia, marcarHecho, nombreEstado, pasoActual, pendientes, proponerMinima, saludoDeHoy,
  tareaActual, hoyCalendario, logrosDeHoy,
} from '../logica';
import { AHORA_NO } from '../mensajes';
import { abrirHoja, ir, prepararTeclado, toast } from '../ui';
import { TRAZO_FINO, Logo } from '../componentes/comunes';
import { ICONO_ESTADO } from './Checkin';
import type { Categoria, Tarea } from '../tipos';

export const ICONO_CATEGORIA: Record<Categoria, typeof Home> = { casa: Home, estudios: BookOpen, otra: Shapes };
export const NOMBRE_CATEGORIA: Record<Categoria, string> = { casa: 'Casa', estudios: 'Estudios', otra: 'Otra' };

/** Etiqueta suave de fecha. Si ya pasó, no se muestra (nada de «atrasado»). */
export function textoFecha(f: string): string | undefined {
  const hoy = hoyCalendario();
  if (f < hoy) return undefined;
  if (f === hoy) return 'para hoy';
  const [y, m, d] = f.split('-').map(Number);
  return 'para el ' + new Date(y, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function abrirCaptura() {
  prepararTeclado(); // en iOS el teclado solo se abre dentro del mismo toque
  abrirHoja({ tipo: 'captura' });
}

function Cabecera() {
  const e = config.value.estado;
  const Icono = ICONO_ESTADO[e];
  return (
    <div class="cabecera">
      <button class="pastilla-estado" onClick={() => ir('checkin')} aria-label={`Estado: ${nombreEstado(e)}. Tocar para cambiarlo`}>
        <Icono size={20} strokeWidth={TRAZO_FINO} />
        {nombreEstado(e)}
      </button>
      <div class="fila" style={{ gap: '2px' }}>
        <button class="btn-icono" onClick={() => ir('hoy')} aria-label="Hoy he conseguido"><Sparkles size={24} strokeWidth={TRAZO_FINO} /></button>
        <button class="btn-icono" onClick={() => ir('rincon')} aria-label="Mi rincón"><Gift size={24} strokeWidth={TRAZO_FINO} /></button>
        <button class="btn-icono" onClick={() => ir('ajustes')} aria-label="Ajustes"><Settings size={24} strokeWidth={TRAZO_FINO} /></button>
      </div>
    </div>
  );
}

function TarjetaTarea({ t }: { t: Tarea }) {
  const c = config.value;
  const enMinima = c.minimaDe === t.id;
  const paso = pasoActual(t);
  const etiqueta = etiquetaDia(t);
  const Icono = ICONO_CATEGORIA[t.categoria];
  const sugerirMinima = proponerMinima(t, c.estado);
  return (
    <section class="tarjeta tarjeta-ahora" aria-label="Lo que toca ahora">
      <div class="etiquetas">
        <span class="etiqueta acento"><span class="punto-ahora" /> Ahora</span>
        <span class="etiqueta"><Icono size={14} strokeWidth={TRAZO_FINO} /> {NOMBRE_CATEGORIA[t.categoria]}</span>
        {etiqueta && <span class="etiqueta">{etiqueta}</span>}
        {t.fechaLimite && textoFecha(t.fechaLimite) && <span class="etiqueta">{textoFecha(t.fechaLimite)}</span>}
      </div>
      <button class="btn-icono mas" onClick={() => abrirHoja({ tipo: 'mas', id: t.id })} aria-label="Más opciones de la tarea">
        <Ellipsis size={24} strokeWidth={TRAZO_FINO} />
      </button>
      <h1 class="tarea-titulo">{t.titulo}</h1>
      {enMinima ? (
        <div class="paso-caja">
          <span class="rotulo" style={{ color: 'var(--logro)' }}>Versión mínima · cuenta igual</span>
          <p class="paso-texto minima">{t.minima}</p>
          <button class="enlace" style={{ alignSelf: 'flex-start', paddingLeft: 0 }} onClick={() => cambiarConfig({ minimaDe: undefined })}>
            Volver a la tarea entera
          </button>
        </div>
      ) : (
        <>
          {paso && (
            <div class="paso-caja">
              <span class="rotulo">Siguiente paso</span>
              <p class="paso-texto">{paso.texto}</p>
            </div>
          )}
          {t.minima && (
            <button class={'sugerencia-plantilla' + (sugerirMinima ? ' usada' : '')} style={sugerirMinima ? {} : { background: 'var(--fondo)' }}
              onClick={() => cambiarConfig({ minimaDe: t.id, fijada: t.id })}>
              <Feather size={20} strokeWidth={TRAZO_FINO} />
              <span>
                {sugerirMinima ? 'Hoy, mejor la versión mínima: ' : 'Versión mínima: '}
                <strong>{t.minima}</strong>
              </span>
            </button>
          )}
        </>
      )}
    </section>
  );
}

export function Ahora() {
  const c = config.value;
  const t = tareaActual.value;
  const [vueltaCompleta, setVueltaCompleta] = useState(false);
  const [saludo] = useState(() => saludoDeHoy());
  const aviso = c.avisoDia && !c.avisoDia.descartado && c.avisoDia.dia === c.ultimoDia ? c.avisoDia : undefined;
  const total = pendientes.value.length;
  const resto = cola.value.resto;
  useEffect(() => setVueltaCompleta(false), [c.estado]);

  const ahoraNo = (tarea: Tarea) => {
    aplazar(tarea);
    const siguiente = tareaActual.peek();
    // Si ya ha pasado por todas, le decimos que no toca nada más (sin culpa)
    if (!siguiente || siguiente.aplazadaEn) setVueltaCompleta(true);
    else toast(AHORA_NO[Math.floor(Math.random() * AHORA_NO.length)]);
  };

  let cuerpo;
  if (vueltaCompleta && t) {
    cuerpo = (
      <section class="tarjeta vacio">
        <Moon size={36} strokeWidth={TRAZO_FINO} color="var(--acento)" />
        <h2>Ahora mismo no toca nada más</h2>
        <p class="secundario">Lo has mirado todo y lo has dejado para luego. Eso también es planificar.</p>
        <button class="btn btn-contorno ancho" onClick={() => setVueltaCompleta(false)}>Volver a mirar</button>
      </section>
    );
  } else if (t) {
    cuerpo = (
      <>
        <TarjetaTarea t={t} />
        <div class="columna">
          <button class="btn btn-primario ancho grande" onClick={() => abrirHoja({ tipo: 'empezar', id: t.id })}>Empezar</button>
          <div class="rejilla-2">
            <button class="btn btn-logro-contorno" onClick={() => marcarHecho(t)}>
              <Check size={22} strokeWidth={2.2} /> Hecho
            </button>
            <button class="btn btn-secundario" onClick={() => ahoraNo(t)}>Ahora no</button>
          </div>
          <button class="btn btn-calma ancho" onClick={() => ir('bloqueo')}>
            <Wind size={22} strokeWidth={TRAZO_FINO} /> Estoy bloqueada
          </button>
        </div>
      </>
    );
  } else if (total > 0) {
    cuerpo = (
      <section class="tarjeta vacio">
        <Moon size={36} strokeWidth={TRAZO_FINO} color="var(--acento)" />
        <h2>Nada encaja con cómo estás ahora</h2>
        <p class="secundario">Y está bien. Lo que hay en la lista pide más energía; puede esperar.</p>
        {resto[0] && (
          <button class="btn btn-contorno ancho" onClick={() => cambiarConfig({ fijada: resto[0].id })}>
            Enséñame una igualmente
          </button>
        )}
        <button class="btn btn-fantasma ancho" onClick={() => ir('bloqueo')}>
          <Wind size={20} strokeWidth={TRAZO_FINO} /> Respirar un momento
        </button>
      </section>
    );
  } else {
    cuerpo = (
      <section class="vacio">
        <Logo />
        <h2>Nada pendiente por aquí</h2>
        <p class="secundario">Cuando tengas la cabeza llena, vuélcalo aquí. Una cosa por línea, sin ordenar.</p>
        <button class="btn btn-primario ancho grande" onClick={abrirCaptura}>
          <Plus size={24} strokeWidth={2} /> Apuntar algo
        </button>
        {logrosDeHoy.value.length > 0 && (
          <button class="enlace" onClick={() => ir('hoy')}>Ver lo que has conseguido hoy</button>
        )}
      </section>
    );
  }

  return (
    <main class="pantalla con-fab">
      <Cabecera />
      {aviso ? (
        <div class="nota" role="status">
          <p>
            {aviso.ayer
              ? `Ayer ${aviso.cuantas === 1 ? 'quedó 1 cosa' : `quedaron ${aviso.cuantas} cosas`}. ${aviso.cuantas === 1 ? 'Sigue' : 'Siguen'} aquí cuando quieras 🌙`
              : `${aviso.cuantas === 1 ? 'Quedó 1 cosa' : `Quedaron ${aviso.cuantas} cosas`} de otros días. ${aviso.cuantas === 1 ? 'Sigue' : 'Siguen'} aquí cuando quieras 🌙`}
          </p>
          <button class="btn-icono" aria-label="Cerrar aviso" onClick={() => cambiarConfig({ avisoDia: { ...aviso, descartado: true } })}>
            <X size={20} strokeWidth={TRAZO_FINO} />
          </button>
        </div>
      ) : (
        total > 0 && <p class="saludo">{saludo}</p>
      )}
      {cuerpo}
      {total > 0 && (
        <button class="enlace" style={{ alignSelf: 'center' }} onClick={() => ir('todas')}>
          Ver todas ({total})
        </button>
      )}
      <button class="fab" onClick={abrirCaptura} aria-label="Apuntar una tarea">
        <Plus size={30} strokeWidth={2} />
      </button>
    </main>
  );
}
