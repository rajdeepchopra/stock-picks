#!/bin/zsh
cd "$(dirname "$0")"
if [[ -z "$OPENAI_API_KEY" ]]; then
  read -rs 'OPENAI_API_KEY?Optional OpenAI API key for stock research (Enter for offline mode): '
  echo
  export OPENAI_API_KEY
fi
node server.js --open
