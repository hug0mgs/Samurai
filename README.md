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
    N["Navegador"] -->|"HTTPS: catálogo e aplicação"| F["Build Vite na AWS"]
    N -->|"HTTPS: manifesto, playlists e segmentos"| C["CloudFront de mídia"]
    C -->|"Busca na origem via OAC"| S["Bucket privado de mídia no S3"]
    N -->|"Medições locais"| P["Painel e CSV"]
```

Para a publicação do frontend na [#9](https://github.com/hug0mgs/Samurai/issues/9), a proposta é servir `dist/` em HTTPS com CloudFront e uma origem S3 privada com OAC, separada da mídia. O endereço público do frontend será definido na publicação. O CDN de mídia existente serve o [manifesto HLS 480p e 720p](https://d1ci1rpp02hez1.cloudfront.net/video_01/master.m3u8). Como as origens podem ser distintas, a [#5](https://github.com/hug0mgs/Samurai/issues/5) valida CORS do manifesto, playlists e segmentos a partir da origem real do site.

## Contratos e próximas entregas

O catálogo vive em `src/catalog/catalog.json` e usa o contrato em `src/contracts/catalog.ts`.

```json
{
  "id": "video-01",
  "title": "Vídeo de demonstração",
  "posterUrl": "./covers/video-01.webp",
  "manifestUrl": "https://d1ci1rpp02hez1.cloudfront.net/video_01/master.m3u8"
}
```

`posterUrl: null` indica que a capa ainda não foi cadastrada. A [#6](https://github.com/hug0mgs/Samurai/issues/6) usa esses dados no catálogo e na página do título. A [#7](https://github.com/hug0mgs/Samurai/issues/7) trata da integração com hls.js, seleção fixa e validação do player. As sessões e o componente de reprodução ficam em `src/player/`.

A [#8](https://github.com/hug0mgs/Samurai/issues/8) implementa a coleta em `src/telemetry/` com o contrato `PlaybackAttempt` em `src/contracts/measurement.ts`. Os tempos são inteiros em milissegundos e `timestamp_utc` é ISO 8601 em UTC. `quality` indica a variante fixa solicitada ou fica ausente em modo Auto. Valores `null` viram campos vazios no CSV e zero indica uma medida válida. `network_profile` registra a condição configurada pelo operador. O esquema completo está em [Redes e validação](docs/redes-e-validacao.md).

Veja também a [arquitetura detalhada](docs/arquitetura.md), [MVP e evolução](docs/mvp.md) e as [instruções do Copilot](.github/copilot-instructions.md).
