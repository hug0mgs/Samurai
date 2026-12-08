# Instruções do Copilot para o Samurai

- Leia o README e a issue antes de editar. Use a arquitetura, o escopo e o protocolo em docs/ como referência.
- Trabalhe com React, TypeScript e Vite. Reutilize os contratos de catálogo e medição em src/contracts/ e mantenha alterações de contrato coordenadas entre catálogo, player e painel.
- Mantenha o frontend estático. A mídia usa HLS por HTTPS no CloudFront. A infraestrutura da AWS e as permissões devem ser alteradas apenas pelas histórias que tratam delas.
- Mantenha os tempos em milissegundos. Preserve a diferença entre zero observado e medida indisponível. Use a origem do vídeo e o perfil de rede da rodada ao reproduzir bugs.
- Valide com npm run build. Inclua no PR os passos manuais relevantes e as evidências pedidas na issue.
- Use nomes técnicos claros em código e português do Brasil na interface e na documentação. Nunca inclua credenciais ou arquivos .env no código.
