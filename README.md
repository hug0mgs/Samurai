# Samurai - Streaming de Vídeos em Nuvem

Site de vídeo sob demanda para Redes Multimídia. A turma vai abrir um catálogo por QR code. A equipe vai usar o player em modo experimento para comparar tempo de início e pausas em condições de rede controladas.

## Rodar localmente

Use **Node 24.14.0** (também indicado em `.nvmrc`) e **npm 11.9.0**.

```bash
npm ci
npm run dev
```

Abra `http://localhost:5173` e selecione **Assistir** no catálogo. A página do título também pode ser aberta diretamente em `/?video=video-01`. Para checar o build de produção localmente:

```bash
npm run build
npm run preview
```

Abra `http://localhost:4173`. `npm run typecheck` verifica somente o TypeScript.

## Instrumentação e testes

Na página do vídeo, abra **Modo experimento** para iniciar uma tentativa, registrar
o perfil de rede, escolher qualidade automática ou fixa (480p/720p), medir o primeiro
quadro e as interrupções e exportar o CSV. O player usa hls.js quando suportado e
HLS nativo como alternativa, com qualidade apenas automática nesse caminho.
O carregamento só começa em **Assistir** ou **Iniciar tentativa**.
Veja o [roteiro do player HLS](docs/validacao-player-hls.md) e o
[roteiro de instrumentação](docs/validacao-instrumentacao.md)
para as limitações, os cenários de revisão e o formato dos dados.

Execute `npm test` para os testes de instrumentação e CSV com o executor do Node 24.

## Arquitetura

```mermaid
flowchart LR
    N["Navegador"] -->|"HTTPS: catálogo e aplicação"| F["Hospedagem na Vercel"]
    N -->|"HTTPS: manifesto, playlists e segmentos"| C["CDN CloudFront de mídia"]
    C -->|"Busca na origem via OAC"| S["Bucket privado de mídia no S3"]
    N -->|"Medições locais"| P["Painel e CSV"]
```

O frontend é hospedado na Vercel, que publica o build estático de `dist/` por HTTPS. Os vídeos permanecem em um bucket privado no S3 e são entregues pelo CloudFront, que serve o [manifesto HLS 480p e 720p](https://d1ci1rpp02hez1.cloudfront.net/video_01/master.m3u8). Como o frontend e a mídia têm origens distintas, o CORS da mídia deve permitir as requisições do domínio do site.

Veja também a [arquitetura detalhada](docs/arquitetura.md), [MVP e evolução](docs/mvp.md) e as [instruções do Copilot](.github/copilot-instructions.md).
