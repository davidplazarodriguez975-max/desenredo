// Aviso sonoro suave al terminar el temporizador (dos notas, flojito).
let ctx: AudioContext | undefined;

/** Hay que llamarlo dentro de un toque: iOS solo deja sonar audio que el usuario ha «desbloqueado». */
export function prepararSonido() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    /* sin sonido, no pasa nada */
  }
}

export function sonarAviso() {
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.05;
    [659.25, 880].forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = t0 + i * 0.35;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 1.5);
    });
  } catch {
    /* nada */
  }
}
