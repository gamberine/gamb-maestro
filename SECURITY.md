# Segurança

Relate vulnerabilidades de forma privada pelo canal de segurança do projeto no GitLab. Não abra issue pública contendo credenciais, tokens, dados pessoais ou instruções de exploração.

O Maestro não coleta telemetria própria. Métricas públicas limitam-se aos dados agregados disponibilizados pelo GitLab para releases e pacotes.

Segredos nunca devem ser adicionados ao Git. A extensão usa `SecretStorage`; perfis SSH devem usar o OpenSSH e seu agente de chaves.
