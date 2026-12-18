# Migração da distribuição do Gamb Maestro

O GitHub é o canal oficial do Gamb Maestro. A versão estável é a publicada em Releases, não a versão informada no código da branch main.

- Release estável: https://github.com/gamberine/gamb-maestro/releases/latest
- Canal para instalações existentes: https://github.com/gamberine/gamb-maestro/releases/latest/download/channel-stable.json
- Nunca desligar a verificação SHA-256 nem instalar sem aprovação.

Em instalações antigas, a origem de atualização vem gravada no script. A partir da pasta de instalação, consulte usando:
\`\`\`powershell
.\check-update.ps1 -ChannelUrl 'https://github.com/gamberine/gamb-maestro/releases/latest/download/channel-stable.json'
\`\`\`

Aplique a atualização pelo mesmo canal somente após validar a versão ofertada, ou reinstale pelo CMD da release estável. A apresentação oficial está no [GitHub Pages](https://gamberine.github.io/gamb-maestro/). Favoritos do GitLab Pages não redirecionam automaticamente.
