# Samurai — Laboratório de Streaming

O Samurai será um site de vídeo sob demanda para a disciplina de Redes Multimídia. A turma poderá abrir o catálogo por QR code, escolher um vídeo e assistir no navegador. A equipe usará um modo experimento para medir a experiência de reprodução em diferentes condições de rede.

| Documento | Conteúdo |
|---|---|
| [Arquitetura e fluxogramas](arquitetura.md) | Componentes, implantação e caminho do vídeo |
| [Escopo e evolução](mvp.md) | MVP, definição de pronto e melhorias |
| [Redes e validação](redes-e-validacao.md) | Conceitos, métricas e protocolo experimental |
| [Player HLS e seleção fixa](validacao-player-hls.md) | Uso, variantes, sessões e roteiro de revisão da #7 |

O repositório já tem histórias para [codificação HLS](https://github.com/hug0mgs/Samurai/issues/1), [S3](https://github.com/hug0mgs/Samurai/issues/2) e [CloudFront](https://github.com/hug0mgs/Samurai/issues/3) marcadas como concluídas. O [manifesto de referência](https://d1ci1rpp02hez1.cloudfront.net/video_01/master.m3u8) anuncia 480p e 720p. Validar playlists, segmentos e reprodução na origem do site faz parte da [issue #5](https://github.com/hug0mgs/Samurai/issues/5). A arquitetura abaixo orienta a implementação do frontend.
