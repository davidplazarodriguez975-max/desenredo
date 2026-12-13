import { useState } from 'preact/hooks';
import { CircleCheck, Footprints, Feather, Scissors, Clock, Gift, ChevronLeft } from 'lucide-preact';
import { Cabecera, Reproductor, TRAZO_FINO } from '../componentes/comunes';
import { contenido, rincon } from '../almacen';
import { elegirMensaje, logrosDeHoy } from '../logica';
import type { ItemRincon, TipoLogro } from '../tipos';

const ICONO: Record<TipoLogro, typeof CircleCheck> = {
  tarea: CircleCheck, minima: Feather, paso: Footprints, dividir: Scissors, tiempo: Clock,
};

export function Hoy() {
  const lista = [...logrosDeHoy.value].sort((a, b) => a.en - b.en);
  const [mensaje] = useState(() => elegirMensaje('fin_dia'));
  const fecha = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const hoy = fecha.charAt(0).toUpperCase() + fecha.slice(1);
  return (
    <main class="pantalla">
      <Cabecera titulo="Hoy he conseguido" />
      <p class="secundario" style={{ marginTop: '-12px', padding: '0 4px' }}>{hoy}</p>
      {lista.length === 0 ? (
        <div class="tarjeta vacio">
          <Footprints size={34} strokeWidth={TRAZO_FINO} color="var(--logro)" />
          <p style={{ fontSize: '19px' }}>Aquí irá apareciendo lo que hagas hoy.</p>
          <p class="secundario">Un paso suelto también cuenta. Una versión mínima, también.</p>
        </div>
      ) : (
        <>
          <ul class="logros">
            {lista.map((l) => {
              const Icono = ICONO[l.tipo];
              const hora = new Date(l.en).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
              let que = l.texto;
              let detalle: string | undefined = l.detalle;
              if (l.tipo === 'paso') detalle = l.detalle ? `Paso de «${l.detalle}»` : 'Un paso';
              if (l.tipo === 'minima') detalle = `Versión mínima${l.detalle ? ': ' + l.detalle : ''} · cuenta igual`;
              if (l.tipo === 'dividir') { que = `Dividiste «${l.texto}»`; detalle = `${l.detalle} · eso también es avanzar`; }
              if (l.tipo === 'tiempo') { que = `${l.detalle} con «${l.texto}»`; detalle = 'Tiempo dedicado'; }
              return (
                <li class="logro-fila">
                  <Icono size={22} strokeWidth={TRAZO_FINO} />
                  <div class="empuja">
                    <div class="que">{que}</div>
                    <div class="detalle">{detalle ? `${detalle} · ` : ''}{hora}</div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div class="mensaje-final">
            {mensaje.texto}
            {mensaje.deDavid && <p class="firma" style={{ marginTop: '8px' }}>— David</p>}
          </div>
        </>
      )}
    </main>
  );
}

export function Rincon() {
  const actuales = new Map([...contenido.value.fotos, ...contenido.value.audios].map((x) => [x.id, x.archivo]));
  const items = rincon.value.map((i) => (actuales.has(i.id) ? { ...i, archivo: actuales.get(i.id) } : i));
  const [foto, setFoto] = useState<ItemRincon | null>(null);
  const fotos = items.filter((i) => i.tipo === 'foto');
  const audios = items.filter((i) => i.tipo === 'audio');
  const mensajes = items.filter((i) => i.tipo === 'mensaje');
  return (
    <main class="pantalla">
      <Cabecera titulo="Mi rincón" />
      {items.length === 0 ? (
        <div class="tarjeta vacio">
          <Gift size={36} strokeWidth={TRAZO_FINO} color="var(--acento)" />
          <p style={{ fontSize: '19px' }}>Aquí se guardan las sorpresas.</p>
          <p class="secundario">Van saliendo solas, de vez en cuando, al terminar cosas. Sin contar nada.</p>
        </div>
      ) : (
        <>
          {fotos.length > 0 && (
            <section class="seccion">
              <span class="rotulo">Fotos</span>
              <div class="rincon-rejilla">
                {fotos.map((f) => (
                  <button class="rincon-foto" onClick={() => setFoto(f)} aria-label={f.titulo || 'Ver foto'}>
                    <img src={f.archivo} alt={f.titulo || ''} loading="lazy" />
                  </button>
                ))}
              </div>
            </section>
          )}
          {audios.length > 0 && (
            <section class="seccion">
              <span class="rotulo">Audios</span>
              {audios.map((a) => <Reproductor archivo={a.archivo!} titulo={a.titulo} />)}
            </section>
          )}
          {mensajes.length > 0 && (
            <section class="seccion">
              <span class="rotulo">Mensajes</span>
              {mensajes.map((m) => (
                <div class="rincon-mensaje">
                  {m.texto}
                  {m.deDavid && <div class="de">— David</div>}
                </div>
              ))}
            </section>
          )}
        </>
      )}
      {foto && (
        <div class="foto-grande" role="dialog" aria-modal="true" aria-label="Foto">
          <div class="cabecera">
            <button class="btn-icono relleno" onClick={() => setFoto(null)} aria-label="Volver"><ChevronLeft size={26} strokeWidth={TRAZO_FINO} /></button>
            <span class="titulo">{foto.titulo || ''}</span>
          </div>
          <img src={foto.archivo} alt={foto.titulo || 'Foto de David'} />
        </div>
      )}
    </main>
  );
}
