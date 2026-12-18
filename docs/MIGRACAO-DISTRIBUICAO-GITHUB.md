# Migração da distribuição do Gamb Maestro

Este commit troca o canal padrão dos novos instaladores e do atualizador para o GitHub. O canal 1.2.0 no código permanece em validação; não anunciar como release estável sem validar todos os anexos.

- Release estável: https://github.com/gamberine/gamb-maestro/releases/latest
- Canal para instalações existentes: https://github.com/gamberine/gamb-maestro/releases/latest/download/channel-stable.json
- Nunca desligar a verificação SHA-256 nem instalar sem aprovação.

Em instalações antigas, a origem de atualização vem gravada no script. A partir da pasta de instalação, consulte usando:
\`\`\`powershell
.\check-update.ps1 -ChannelUrl 'https://github.com/gamberine/gamb-maestro/releases/latest/download/channel-stable.json'
\`\`\`

Aplique a atualização pelo mesmo canal somente após validar a versão ofertada, ou instale o pacote migrado após ele ser publicado. O GitLab Pages não redireciona automaticamente ao arquivar: primeiro validar o novo link público e orientar quem usa o antigo.
