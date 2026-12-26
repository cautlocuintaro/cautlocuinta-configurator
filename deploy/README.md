# Publicare configurator

Live: https://cautlocuinta.solutions/configurator/

Configuratorul rulează ca Worker separat în Cloudflare (`cautlocuinta-configurator`), cu fișiere statice,
pe ruta `cautlocuinta.solutions/configurator*`. Site-ul principal (Worker-ul `cautlocuinta-sedinte`) nu e atins.

## Republicare după modificări în `site/`

```bash
cd "/Users/stefanbira/AI WORK/LISTING CLC/deploy/worker"
rsync -a --delete --exclude 'index-v1.html' --exclude '.DS_Store' ../../site/ public/configurator/
PATH=$HOME/.local/node/bin:$PATH wrangler deploy
```
