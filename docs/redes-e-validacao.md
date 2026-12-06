# Conceitos de redes e protocolo de validação

| Conceito | Como será aplicado |
|---|---|
| Cliente-servidor, DNS e HTTPS | O navegador usa um endereço público, solicita o site e a mídia por HTTPS e autentica o servidor pelo certificado. |
| HLS e segmentação | O manifesto mestre indica as variantes. A playlist da variante lista segmentos. Usar a aba Network para mostrar a sequência de requisições. |
| CDN, origem e cache | O CloudFront entrega a mídia usando o S3 como origem. Diferenciar o cache do navegador do cache da CDN e anotar o comportamento da CDN quando observável. |
| Vazão e bitrate | A vazão representa a taxa de entrega de dados. O bitrate é a taxa de dados da mídia. Usar essas duas grandezas para escolher a limitação e interpretar as medidas. |
| Buffer e qualidade da experiência | Dados já recebidos sustentam a reprodução durante variações de rede. Medir início e interrupções, com a mesma janela de observação. |
| ABR | Em modo automático, acompanhar a escolha de variante pelo player enquanto as condições mudam. Distinguir nível reportado pelo player, segmentos requisitados e resolução de quadros já exibidos. |

## Rodadas com qualidade fixa

**Pergunta:** como a limitação de download afeta o tempo de início e as pausas das variantes 480p e 720p entregues pelo CloudFront?

1. Usar o mesmo título, aparelho, navegador, build, CDN e janela de observação. Iniciar o download no clique e recriar a sessão a cada rodada. Testar em aba visível.
2. Usar o Chrome DevTools para configurar o perfil de download. O manifesto anuncia médias de aproximadamente **1,12 Mb/s** em 480p e **2,59 Mb/s** em 720p. Usar essas taxas como referência para escolher e verificar o limite em um piloto.
3. Cruzar 480p e 720p com rede sem limitação artificial e rede limitada. Planejar três tentativas por cenário. Manter igual o atraso configurado nas comparações que isolam a vazão. Desativar o cache do navegador e registrar a política de cache da CDN separadamente.
4. Medir do clique ao primeiro quadro e, após o início, contar e somar pausas por falta de dados até o fim da janela. Excluir pausa manual e busca. Registrar erro, cancelamento, falta de suporte e timeout como status, com a medida indisponível em branco.
5. Guardar as tentativas e apresentar mediana e dispersão por cenário. O tempo até o primeiro quadro inclui entrega e processamento no navegador. Comparar as duas codificações reais, que também diferem em bitrate.

CSV mínimo: `run_id,timestamp_utc,video_id,mode,quality,network_profile,startup_ms,stalls_count,stalls_ms,observation_ms,status`.

## Rodadas com adaptação automática

Executar separadamente **rede normal → limitada → restaurada**, com fases marcadas no tempo. Registrar os níveis reportados pelo hls.js e os segmentos observados, junto com as pausas. Relatar as trocas efetivas ou a ausência delas. Considerar o buffer acumulado, os limites do perfil e a duração de cada fase ao discutir o resultado.

Referências: [especificação HLS](https://www.rfc-editor.org/rfc/rfc8216), [eventos do hls.js](https://github.com/video-dev/hls.js/blob/master/docs/API.md) e [perfis de rede e cache no Chrome DevTools](https://developer.chrome.com/docs/devtools/network/reference/).
