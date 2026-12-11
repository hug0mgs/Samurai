# Player HLS e seleção fixa (#7)

## Uso e ciclo da sessão

Execute `npm ci`, `npm test`, `npm run build` e `npm run dev`.
Abra `http://localhost:5173/?video=video-01`. **Assistir** inicia a reprodução
com qualidade automática. Apenas abrir a página não solicita o manifesto.

Em **Abrir modo experimento**, escolha **480p**, **720p** ou **Automática**, informe
o perfil e a janela e clique em **Iniciar tentativa**. A captura de primeiro quadro
é armada antes de iniciar o player. A qualidade fica bloqueada durante a medição;
cancele ou aguarde o fim da janela antes de alterar a seleção.

`src/player/session.ts` usa uma instância de hls.js por sessão. Com
`autoStartLoad: false` e `testBandwidth: false`, o manifesto é lido sem iniciar
uma amostra de segmentos de outra qualidade. Em `MANIFEST_PARSED`, a altura
identifica o nível; `startLevel` e `loadLevel` são definidos antes de `startLoad(0)`.
Uma resolução ausente produz incompatibilidade, sem substituir silenciosamente
a qualidade solicitada.

Erros fatais encerram a sessão. **Tentar novamente** ou **Nova tentativa** cria
outra sessão. Encerrar a medição, substituir a tentativa, abrir o modo experimento
ou desmontar o componente destrói a instância, remove listeners e libera a fonte
do elemento de vídeo. Eventos e promessas de sessões encerradas são ignorados.

O painel/CSV mantém `quality` como resolução **solicitada**. A mensagem de qualidade
observada usa o segmento em reprodução reportado por `FRAG_CHANGED`, não uma
medição da resolução do quadro decodificado. Compare também as requisições no Network.

## Compatibilidade

Quando hls.js é suportado, oferece seleção fixa. Sem esse suporte, o player usa
HLS nativo se disponível. Nesse caminho, o seletor permanece em Automática,
a limitação aparece na interface e `quality` fica vazio no CSV. A reprodução comum
não exige `requestVideoFrameCallback`; a medição exige essa API e registra
`unsupported` se ela estiver ausente. Sem nenhum caminho HLS, há erro explícito.

O código do player é carregado apenas na página do vídeo, para não aumentar
o carregamento inicial do catálogo.

## Roteiro de revisão

Use um único vídeo de referência com ambas as resoluções e o mesmo navegador.

1. Na aba Network, desative o cache e filtre por `m3u8` e `ts`/`m4s`. Abra a página:
   não deve haver requisições de mídia antes de **Assistir** ou **Iniciar tentativa**.
2. Faça uma tentativa em 480p. Confira a altura anunciada pelo master, a playlist
   selecionada e os primeiros segmentos dessa variante. Salve URL, status HTTP e
   captura da aba Network. Verifique painel e CSV com `fixed,480p`.
3. Repita em 720p; os primeiros segmentos devem pertencer à outra variante.
   Não use somente o rótulo do seletor como evidência de entrega.
4. Durante uma rodada, confirme que **Nova tentativa** e **Exportar CSV** ficam
   desabilitados. Clique em **Cancelar tentativa**, confira `canceled` e inicie
   **Nova tentativa**: ela deve ter UUID próprio, sem linhas duplicadas. Ao sair ou abrir outro título,
   confira que requisições da sessão anterior são canceladas e não continuam.
5. Bloqueie o manifesto ou os segmentos no DevTools. Aguarde erro/timeout;
   desbloqueie e tente novamente. A falha não impede outra sessão.
6. Em um celular real compatível, teste os controles, reprodução inline e uma nova
   tentativa. Quando o caminho for nativo, confira o seletor apenas automático e
   a limitação informada. Uma viewport estreita não substitui esse teste.

## Verificações locais em 11/12/2026

`npm test`: 21 testes passaram, incluindo seleção por altura antes do primeiro
segmento, resolução ausente, alternativa nativa, falhas e descarte de eventos tardios.

No navegador desktop, `video-01` reproduziu 480p e 720p com janelas de cinco segundos.
O CSV baixado foi conferido: dois UUIDs distintos, `mode=fixed`, respectivas
qualidades, milissegundos inteiros e duas linhas concluídas:

| Variante | Início (ms) | Pausas | Pausas (ms) | Janela efetiva (ms) |
|---|---:|---:|---:|---:|
| 480p | 1951 | 0 | 0 | 5011 |
| 720p | 1940 | 0 | 0 | 5016 |

Esses valores são evidência de funcionamento, sem controle experimental de cache
ou rede, e não permitem comparar performance entre as qualidades.
Também foram verificados substituição/cancelamento de tentativas e layout estreito
com rolagem restrita à tabela, sem transbordamento horizontal da página.

Ainda pendentes: capturas da aba Network com URLs de playlists/segmentos,
falha de rede e recuperação no navegador e reprodução em um celular físico.

Referência: [API pública do hls.js](https://github.com/video-dev/hls.js/blob/master/docs/API.md).
