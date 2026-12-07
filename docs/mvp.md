# MVP e evolução do produto

## O que será desenvolvido

A turma terá um catálogo de vídeos sob demanda que abre por QR code. Cada título leva a um player com reprodução, pausa e avanço. A equipe usa o mesmo player em **Modo experimento** para fixar a qualidade, iniciar uma tentativa e ler os resultados sem sair da tela.

## MVP

1. **Base e contratos** ([#4](https://github.com/hug0mgs/Samurai/issues/4)). Definir a estrutura do frontend, o catálogo e o formato das medições.
2. **HLS na AWS** ([#5](https://github.com/hug0mgs/Samurai/issues/5)). Validar o manifesto, as playlists e segmentos de 480p e 720p, incluindo CORS.
3. **Catálogo responsivo e player** ([#6](https://github.com/hug0mgs/Samurai/issues/6), [#7](https://github.com/hug0mgs/Samurai/issues/7)). Partir de um vídeo. No ambiente experimental com hls.js, liberar seleção fixa de 480p e 720p. No caminho HLS nativo, documentar quais controles estão disponíveis.
4. **Painel e dados** ([#8](https://github.com/hug0mgs/Samurai/issues/8)). Mostrar tempo até o primeiro quadro, número de pausas por falta de dados e tempo total em pausas. Oferecer **Nova tentativa** e exportação CSV.
5. **Publicação** ([#9](https://github.com/hug0mgs/Samurai/issues/9)). Publicar o site por HTTPS na AWS. Conferir QR, reprodução e abertura do link direto em um celular conectado por outra rede.

**Pronto para o MVP:** um aluno abre o catálogo no celular e assiste ao vídeo. Em um navegador de teste, a equipe reproduz nas duas qualidades fixas, confirma as variantes no DevTools e exporta as medidas. A condição de rede exibida no painel identifica o perfil configurado pelo operador no teste.

## Projeto final e melhorias posteriores

- **Validação controlada** ([#10](https://github.com/hug0mgs/Samurai/issues/10)). Comparar as duas variantes com rede normal e limitada e apresentar dados e limitações.
- **Qualidade automática** ([#11](https://github.com/hug0mgs/Samurai/issues/11)). Ativar ABR e registrar o que acontece ao reduzir e restaurar a vazão. Associar as fases ao nível reportado pelo player, aos segmentos requisitados e às pausas.
- **Apresentação** ([#12](https://github.com/hug0mgs/Samurai/issues/12)). Convidar a turma por QR code e demonstrar uma rodada controlada, acompanhada dos gráficos das rodadas anteriores. Preparar o artigo SBC e guardar uma execução para usar se a rede da sala oscilar.

Como evolução opcional, adicionar mais títulos ou executar a transcodificação com FFmpeg na AWS e medir o tempo por variante. Isso permite investigar processamento em nuvem além da distribuição.
