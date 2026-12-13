import { useState } from 'preact/hooks';
import { Feather, Target, LifeBuoy } from 'lucide-preact';
import { Logo, TRAZO_FINO } from '../componentes/comunes';
import { contenido } from '../almacen';
import { BIENVENIDA_POR_DEFECTO } from '../mensajes';

export function Bienvenida(props: { alSeguir: () => void }) {
  const texto = contenido.value.bienvenida || BIENVENIDA_POR_DEFECTO;
  return (
    <main class="pantalla">
      <div class="espacio" style={{ maxHeight: '40px' }} />
      <Logo dibujar />
      <p class="mensaje-david">{texto}</p>
      <div class="espacio" />
      <button class="btn btn-primario ancho grande" onClick={props.alSeguir}>Empezar</button>
    </main>
  );
}

const TARJETAS = [
  {
    icono: Target,
    titulo: 'Una cosa cada vez',
    texto: 'Al abrir verás solo lo que toca ahora y su siguiente paso. Todo lo demás espera tranquilo en «Ver todas».',
  },
  {
    icono: Feather,
    titulo: 'Apunta sin pensar',
    texto: 'Toca + y escribe. No hace falta ordenar ni decidir nada: el orden lo propongo yo y tú mandas.',
  },
  {
    icono: LifeBuoy,
    titulo: 'Si te atascas',
    texto: 'Toca «Estoy bloqueada»: respiramos, buscamos un paso diminuto y, si quieres, elijo yo. Hacer la versión mínima cuenta. Dividir una tarea, también.',
  },
];

export function Tutorial(props: { alTerminar: () => void }) {
  const [i, setI] = useState(0);
  const t = TARJETAS[i];
  const Icono = t.icono;
  const ultima = i === TARJETAS.length - 1;
  return (
    <main class="pantalla">
      <div class="cabecera">
        <div class="puntos-progreso" style={{ paddingLeft: '8px' }}>
          {TARJETAS.map((_, j) => <span class={j === i ? 'activo' : j < i ? 'hecho' : ''} />)}
        </div>
        <button class="enlace" onClick={props.alTerminar}>Saltar</button>
      </div>
      <div class="espacio" />
      <div class="tutorial-tarjeta" key={i}>
        <div class="icono-grande"><Icono size={32} strokeWidth={TRAZO_FINO} /></div>
        <h2>{t.titulo}</h2>
        <p style={{ fontSize: '19px' }} class="secundario">{t.texto}</p>
      </div>
      <div class="espacio" />
      <button class="btn btn-primario ancho grande" onClick={() => (ultima ? props.alTerminar() : setI(i + 1))}>
        {ultima ? 'Vamos' : 'Siguiente'}
      </button>
    </main>
  );
}
