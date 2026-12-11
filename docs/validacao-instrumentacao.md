# Validação da instrumentação (#8)

## Uso

Execute `npm ci`, `npm test` e `npm run build`. Para abrir a interface, execute
`npm run dev`, acesse `http://localhost:5173/?video=video-01` e clique em
**Abrir modo experimento**. Configure o perfil no DevTools e registre seu nome no
campo **Perfil de rede**; esse campo apenas identifica a condição aplicada pelo operador.
Escolha a janela em segundos e clique em **Iniciar tentativa**.

A captura é armada antes de atribuir a URL, carregar e reproduzir a mídia.
`performance.now()` mede o clique até o callback do primeiro quadro; a janela
de observação começa nesse quadro. Os resultados são inteiros em milissegundos.
O callback indica envio ao compositor, com a precisão e o atraso próprios da API;
não é uma medição física da tela.

O caminho atual usa HLS nativo e registra `mode=auto`, `quality=null`.
A variante efetiva não é exposta pelo player nativo. Seleção fixa e hls.js são
responsabilidade da #7; não interprete este resultado como uma rodada fixa.
Navegadores sem HLS nativo ou sem a API do primeiro quadro registram `unsupported`.

## Roteiro manual de revisão

1. **Início normal:** use um navegador com HLS nativo e
   `requestVideoFrameCallback`. Inicie a tentativa com rede normal. Confira UUID,
   horário UTC, perfil e início. Aguarde a janela: o status deve ser `completed`.
2. **Duas pausas:** aumente a janela, limite/bloqueie a entrega de segmentos pelo
   DevTools até esgotar o buffer e restaure a rede. Repita. A contagem deve ser dois;
   `waiting` repetidos durante a mesma interrupção não criam novas pausas.
3. **Pausa manual:** pause e espere alguns segundos; retome. Esse intervalo não
   deve aumentar a duração ou a contagem das interrupções. A janela continua correndo.
4. **Busca:** avance fora do buffer e aguarde a retomada. O intervalo de busca não
   deve ser contabilizado como pausa por falta de dados, inclusive quando `waiting`
   precede `seeking`.
5. **Erro:** bloqueie o manifesto no DevTools e inicie novamente. Confira `error`
   (ou `timeout` após 30 s sem primeiro quadro). Medidas indisponíveis são `—`.
6. **Incompatibilidade:** em um navegador sem a API, confira `unsupported` e a
   explicação no painel, sem valores iniciais fabricados.
7. **Tentativas consecutivas:** clique em **Nova tentativa** durante uma rodada.
   A anterior deve ficar `canceled`. A nova recebe outro UUID, um novo elemento de
   vídeo e contadores zerados. Eventos atrasados não adicionam linhas.
8. **CSV:** cancele ou aguarde a rodada e exporte. Deve haver uma linha por UUID,
   cabeçalho único e separadores CRLF. Confira números inteiros em ms, zero válido,
   `null` como campo vazio e perfis com vírgulas/aspas corretamente escapados.

O CSV preserva o contrato existente:
`run_id,timestamp_utc,video_id,mode,quality,network_profile,startup_ms,stalls_count,stalls_ms,observation_ms,status`.
`quality` corresponde ao nível solicitado e `observation_ms` à janela efetiva.
Só tentativas encerradas podem ser exportadas. Os resultados ficam na memória da
página; exporte antes de navegar ou recarregar.

## Verificação automatizada

`npm test` usa o executor nativo do Node 24 com eventos de vídeo e relógio controlados.
Os testes cobrem início, duas interrupções, exclusões, falha, incompatibilidade,
timeout, janela, isolamento de sessões e CSV. Não substituem o roteiro manual com
mídia real e rede limitada.
