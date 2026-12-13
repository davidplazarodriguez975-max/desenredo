#!/bin/bash
# Doble clic para publicar los cambios de Desenredo (fotos, audios, mensajes...).
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
echo ""
echo "🧶  Publicando Desenredo..."
echo ""
if [ ! -d node_modules ]; then
  echo "Instalando lo necesario (solo la primera vez)..."
  npm install --silent || { echo "❌ No se pudo instalar."; read -r -p "Pulsa Enter para cerrar"; exit 1; }
fi
node scripts/preparar-fotos.mjs || { echo ""; read -r -p "No se ha publicado nada. Pulsa Enter para cerrar"; exit 1; }
git add -A
if git diff --cached --quiet; then
  echo ""
  echo "No hay cambios nuevos que publicar."
else
  git commit -q -m "Contenido de David actualizado" && echo "Cambios guardados."
fi
if git push -q; then
  echo ""
  echo "✅  Listo. En 2 o 3 minutos estará en la web."
  echo "    Irene lo verá la próxima vez que abra la app con conexión."
else
  echo ""
  echo "❌  No se pudo subir. ¿Hay conexión a internet?"
fi
echo ""
read -r -p "Pulsa Enter para cerrar esta ventana"
