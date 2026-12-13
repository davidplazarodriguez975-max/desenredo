import { useState } from 'preact/hooks';
import { Zap, Smile, BatteryLow, Waves, CloudRain, Wind } from 'lucide-preact';
import type { Estado } from '../tipos';
import { config, cambiarConfig } from '../almacen';
import { ESTADOS } from '../logica';
import { ir, irInicio } from '../ui';
import { TRAZO_FINO } from '../componentes/comunes';

export const ICONO_ESTADO: Record<Estado, typeof Zap> = {
  con_pilas: Zap,
  normal: Smile,
  cansada: BatteryLow,
  agobiada: Waves,
  de_bajon: CloudRain,
};

export function Checkin() {
  const [preguntaRespirar, setPreguntaRespirar] = useState(false);
  const actual = config.value.ultimoCheckin ? config.value.estado : undefined;
  const elegir = (e: Estado) => {
    cambiarConfig({ estado: e, ultimoCheckin: Date.now(), fijada: undefined, minimaDe: undefined });
    if (e === 'agobiada') setPreguntaRespirar(true);
    else irInicio();
  };

  if (preguntaRespirar)
    return (
      <main class="pantalla">
        <div class="espacio" />
        <div class="columna" style={{ alignItems: 'center', textAlign: 'center', gap: '18px' }}>
          <div class="celebra-check" style={{ background: 'var(--acento-suave)', color: 'var(--acento)' }}>
            <Wind size={40} strokeWidth={TRAZO_FINO} />
          </div>
          <h1>¿Respiramos un momento antes?</h1>
          <p class="secundario" style={{ fontSize: '19px' }}>Un minuto, nada más. Luego vemos solo una cosa pequeña.</p>
        </div>
        <div class="espacio" />
        <button class="btn btn-primario ancho grande" onClick={() => ir('respirar', { reemplazar: true })}>Sí, respiramos</button>
        <button class="btn btn-fantasma ancho" onClick={irInicio}>Ahora no</button>
      </main>
    );

  return (
    <main class="pantalla">
      <div class="espacio" style={{ maxHeight: '28px' }} />
      <h1>¿Cómo estás?</h1>
      <p class="secundario" style={{ marginTop: '-8px' }}>Así te propongo cosas que encajen contigo ahora.</p>
      <div class="estados">
        {ESTADOS.map(({ id, nombre }) => {
          const Icono = ICONO_ESTADO[id];
          return (
            <button class="estado-boton" aria-pressed={actual === id} onClick={() => elegir(id)}>
              <Icono size={30} strokeWidth={TRAZO_FINO} />
              {nombre}
            </button>
          );
        })}
      </div>
      <div class="espacio" />
      {config.value.ultimoCheckin > 0 && (
        <button class="enlace" style={{ alignSelf: 'center' }} onClick={() => (cambiarConfig({ ultimoCheckin: Date.now() }), irInicio())}>
          Sigo igual
        </button>
      )}
    </main>
  );
}
