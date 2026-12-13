import { useEffect, useState } from 'preact/hooks';
import { Check, Gift, Heart } from 'lucide-preact';
import { celebracion, ir, reduceMovimiento } from '../ui';
import { Reproductor, TRAZO_FINO } from './comunes';
import type { ItemRincon } from '../tipos';

const CHISPAS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const d = 70 + (i % 3) * 18;
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, color: i % 2 ? 'var(--logro)' : 'var(--acento)' };
});

export function VerSorpresa({ item }: { item: ItemRincon }) {
  if (item.tipo === 'foto' && item.archivo)
    return <img src={item.archivo} alt={item.titulo || 'Foto de David'} style={{ borderRadius: '18px', maxHeight: '44vh', objectFit: 'contain', width: '100%' }} />;
  if (item.tipo === 'audio' && item.archivo) return <Reproductor archivo={item.archivo} titulo={item.titulo} />;
  return <p class="celebra-texto" style={{ fontSize: '20px' }}>{item.texto}</p>;
}

export function Celebracion() {
  const c = celebracion.value;
  const [fase, setFase] = useState<'celebra' | 'regalo' | 'abierto'>('celebra');
  const animar = !reduceMovimiento();
  useEffect(() => setFase('celebra'), [c]);
  // Sin sorpresa, se cierra sola al rato
  useEffect(() => {
    if (!c || c.sorpresa) return;
    const id = window.setTimeout(() => (celebracion.value = null), 4500);
    return () => clearTimeout(id);
  }, [c]);
  if (!c) return null;
  const cerrar = () => (celebracion.value = null);
  const s = c.sorpresa;
  return (
    <div class="celebra" onClick={(e) => e.target === e.currentTarget && !s && cerrar()}>
      <div class={'celebra-caja' + (animar ? ' anima' : '')} role="dialog" aria-modal="true" aria-label="¡Hecho!">
        {fase === 'celebra' && (
          <>
            {CHISPAS.map((ch) => (
              <span class="chispa" style={{ background: ch.color, '--dx': ch.dx + 'px', '--dy': ch.dy + 'px' }} />
            ))}
            <div class="celebra-check"><Check size={46} strokeWidth={2.4} /></div>
            {c.minima && <span class="etiqueta logro">Versión mínima · cuenta igual</span>}
            <p class="celebra-texto">{c.texto.texto}</p>
            {c.texto.deDavid && <p class="firma">— David</p>}
            {s ? (
              <button class="btn btn-primario ancho grande" onClick={() => setFase('regalo')}>
                <Gift size={24} strokeWidth={TRAZO_FINO} /> Tienes una sorpresa
              </button>
            ) : (
              <button class="btn btn-secundario ancho" onClick={cerrar}>Seguir</button>
            )}
          </>
        )}
        {fase === 'regalo' && s && (
          <>
            <div class="regalo">
              <Gift size={40} strokeWidth={TRAZO_FINO} />
              <p class="celebra-texto">{s.deDavid ? 'Una sorpresa de David' : 'Una sorpresa para ti'}</p>
              <p class="secundario pequeno">Sale de vez en cuando, sin avisar.</p>
            </div>
            <button class="btn btn-primario ancho grande" onClick={() => setFase('abierto')}>Abrir</button>
          </>
        )}
        {fase === 'abierto' && s && (
          <>
            <VerSorpresa item={s} />
            {s.deDavid && s.tipo === 'mensaje' && <p class="firma">— David</p>}
            <p class="secundario pequeno" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <Heart size={16} strokeWidth={TRAZO_FINO} /> Guardado en Mi rincón
            </p>
            <div class="rejilla-2" style={{ width: '100%' }}>
              <button class="btn btn-secundario" onClick={() => (cerrar(), ir('rincon'))}>Mi rincón</button>
              <button class="btn btn-primario" onClick={cerrar}>Seguir</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
