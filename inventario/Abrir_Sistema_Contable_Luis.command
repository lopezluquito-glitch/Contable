#!/bin/bash
# Abre SISTEMA CONTABLE LUIS como aplicacion (Mac). Si no hay Chrome o Edge, usa el navegador predeterminado.
DIR="$(cd "$(dirname "$0")" && pwd)"
URL="file://$DIR/index.html"
if [ -d "/Applications/Google Chrome.app" ]; then open -na "Google Chrome" --args --app="$URL" --window-size=1440,900
elif [ -d "/Applications/Microsoft Edge.app" ]; then open -na "Microsoft Edge" --args --app="$URL" --window-size=1440,900
else open "$DIR/index.html"; fi
