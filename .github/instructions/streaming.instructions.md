---
applyTo: "src/contracts/**/*.ts,src/player/**/*,src/telemetry/**/*"
---

# Player e telemetria

- Use a API pública do hls.js e remova instâncias e listeners quando a sessão terminar.
- O modo fixo escolhe a variante antes de carregar os segmentos. Use o mesmo navegador para comparar qualidades.
- Meça o primeiro quadro com o relógio monotônico do navegador. Exclua o carregamento inicial, buscas e pausas manuais das pausas por falta de dados.
- Identifique cada tentativa e registre o perfil de rede aplicado pelo operador. Use campos vazios no CSV quando a medida estiver indisponível.
