import { Share, SquarePlus, Ellipsis } from 'lucide-preact';

const base = import.meta.env.BASE_URL;

export function Instalacion(props: { alSaltar: () => void }) {
  return (
    <main class="pantalla" style={{ gap: '24px' }}>
      <div class="espacio" style={{ maxHeight: '24px' }} />
      <div class="columna" style={{ alignItems: 'center', gap: '18px', textAlign: 'center' }}>
        <img class="icono-app" src={base + 'apple-touch-icon.png'} alt="" width={96} height={96} />
        <h1>Desenredo</h1>
        <p class="secundario" style={{ fontSize: '19px', maxWidth: '320px' }}>
          De la maraña de cosas en la cabeza a un solo hilo: lo que toca ahora.
        </p>
      </div>

      <div class="columna" style={{ gap: '14px' }}>
        <h2 style={{ fontSize: '21px' }}>Ponla en tu pantalla de inicio</h2>
        <ol class="pasos-instalar">
          <li class="paso-instalar">
            <span class="num">1</span>
            <span class="dibujo" aria-hidden="true">
              <svg width="70" height="44" viewBox="0 0 70 44">
                <rect x="1" y="8" width="68" height="28" rx="14" fill="var(--superficie)" />
                <rect x="10" y="18" width="28" height="8" rx="4" fill="var(--linea-fuerte)" />
              </svg>
              <span style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--acento)', display: 'flex' }}>
                <Share size={22} strokeWidth={2} />
              </span>
            </span>
            <span class="texto">
              Toca <strong>Compartir</strong> <Share size={17} strokeWidth={2} style={{ verticalAlign: '-3px', color: 'var(--acento)' }} />.
              <span class="secundario pequeno" style={{ display: 'block' }}>
                Si no lo ves, toca antes <Ellipsis size={16} strokeWidth={2} style={{ verticalAlign: '-3px' }} /> abajo.
              </span>
            </span>
          </li>
          <li class="paso-instalar">
            <span class="num">2</span>
            <span class="dibujo" aria-hidden="true">
              <svg width="76" height="48" viewBox="0 0 76 48">
                <rect x="2" y="4" width="72" height="18" rx="6" fill="var(--superficie)" />
                <rect x="2" y="26" width="72" height="18" rx="6" fill="var(--acento-suave)" stroke="var(--acento)" stroke-width="1.5" />
                <rect x="8" y="11" width="34" height="4" rx="2" fill="var(--linea-fuerte)" />
                <rect x="8" y="33" width="40" height="4" rx="2" fill="var(--texto2)" />
                <rect x="58" y="30" width="10" height="10" rx="2.5" fill="none" stroke="var(--acento)" stroke-width="1.5" />
                <path d="M63 32.5v5M60.5 35h5" stroke="var(--acento)" stroke-width="1.5" stroke-linecap="round" />
              </svg>
            </span>
            <span class="texto">
              Baja y toca <strong>«Añadir a pantalla de inicio»</strong>{' '}
              <SquarePlus size={17} strokeWidth={2} style={{ verticalAlign: '-3px', color: 'var(--acento)' }} />.
              <span class="secundario pequeno" style={{ display: 'block' }}>A veces está dentro de «Ver más».</span>
            </span>
          </li>
          <li class="paso-instalar">
            <span class="num">3</span>
            <span class="dibujo" aria-hidden="true">
              <svg width="76" height="48" viewBox="0 0 76 48">
                <rect x="2" y="4" width="72" height="40" rx="8" fill="var(--superficie)" />
                <rect x="8" y="12" width="14" height="14" rx="4" fill="var(--fondo)" />
                <circle cx="18" cy="19" r="2.5" fill="var(--acento)" />
                <rect x="26" y="15" width="22" height="4" rx="2" fill="var(--linea-fuerte)" />
                <rect x="50" y="30" width="20" height="9" rx="4.5" fill="var(--acento)" />
              </svg>
            </span>
            <span class="texto">
              Toca <strong>Añadir</strong>, arriba a la derecha. Ya está: ábrela desde su icono.
            </span>
          </li>
        </ol>
      </div>

      <div class="espacio" />
      <p class="secundario pequeno centro">Es tuya y vive en tu iPhone: sin cuentas, sin contraseñas.</p>
      <button class="enlace" onClick={props.alSaltar} style={{ alignSelf: 'center' }}>
        Solo quiero echar un vistazo
      </button>
    </main>
  );
}
