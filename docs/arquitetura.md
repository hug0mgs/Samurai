# Arquitetura e fluxogramas

## Componentes

| Componente | Tecnologia proposta | Responsabilidade |
|---|---|---|
| Interface web | React, TypeScript e Vite | Catálogo, página do vídeo e painel do modo experimento |
| Catálogo | JSON estático | Identificador, título, capa e URL do manifesto por vídeo |
| Player | HTML `<video>`, hls.js e HLS nativo conforme o navegador | Ler o manifesto, requisitar segmentos e reproduzir o vídeo |
| Mídia | Amazon S3 e CloudFront com OAC | Armazenar playlists e segmentos no S3 e distribuí-los pelo CloudFront |
| Hospedagem web | Build estático por HTTPS na AWS | Servir o catálogo e o player. A equipe registra o destino na [#4](https://github.com/hug0mgs/Samurai/issues/4) e publica na [#9](https://github.com/hug0mgs/Samurai/issues/9). |
| Instrumentação | APIs do navegador e exportação CSV | Medir o primeiro quadro, contar pausas por falta de dados e guardar tentativas |

O site pode usar a mesma origem pública da mídia ou um endereço próprio. Se forem origens diferentes, validar o CORS para o manifesto principal, as playlists de variante e os segmentos a partir da origem real do site. O frontend é estático, com medições locais e exportação direta pelo navegador.

## Da entrada à reprodução

```mermaid
flowchart LR
    Q["QR code"] --> N["Navegador"]
    N -->|"HTTPS: site, catálogo e capas"| W["Hospedagem estática AWS"]
    N -->|"HTTPS: manifesto, playlist e segmentos"| C["CloudFront"]
    C -->|"Busca na origem quando necessário"| S["S3: arquivos HLS"]
    N -->|"Métricas coletadas no player"| P["Painel local e CSV"]
```

1. O QR code abre a URL do catálogo. A pessoa escolhe um título.
2. No modo experimento, a equipe escolhe a qualidade antes de clicar em **Assistir**. O navegador inicia o cronômetro antes de solicitar a mídia.
3. O player lê o manifesto mestre. Em seguida, busca a playlist da variante e os segmentos pela URL pública do CloudFront. Quando precisa buscar conteúdo na origem, o CloudFront acessa o S3.
4. O navegador decodifica e exibe o vídeo. O painel atualiza as medidas da tentativa no dispositivo que está assistindo.

## Fluxograma da tentativa

```mermaid
flowchart TD
    A["Selecionar 480p ou 720p"] --> B["Clicar em Assistir e iniciar o relógio"]
    B --> C["Carregar HLS e aguardar o primeiro quadro"]
    C --> D{"O primeiro quadro chegou?"}
    D -->|"Sim"| E["Registrar tempo de início"]
    D -->|"Erro ou fim do prazo"| F["Registrar tentativa sem início"]
    E --> G["Observar pausas por falta de dados"]
    G --> H["Encerrar tentativa e exportar CSV"]
    F --> H
```

Referências de implementação: [API do hls.js](https://github.com/video-dev/hls.js/blob/master/docs/API.md) e [API do primeiro quadro](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback).
