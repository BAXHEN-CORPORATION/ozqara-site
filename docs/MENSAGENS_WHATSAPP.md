# Mensagens de WhatsApp e comparação de variações

## Fluxo vigente — confirmação e convite especial, 15/12/2026

A abordagem padrão começa com uma mensagem curta para confirmar se o contato corresponde à pessoa ou marca do Instagram, identificando Tessa Valcour e a OZQARA. A confirmação pública do telefone continua útil para a pesquisa; a resposta explícita no WhatsApp é a passagem para a próxima etapa. Não tratar silêncio, entrega, leitura ou resposta automática como confirmação, nem repetir a pergunta quando a pessoa já confirmou no chat.

Depois da confirmação, use **V13 — Curiosidade após confirmação do contato**: um detalhe real do trabalho, a ligação que motivou o convite e **Criei esse convite especialmente para você:** com o endereço individual. As versões em português, inglês e francês não repetem saudação ou apresentação de Tessa. A proposta editorial, a edição e as condições de participação ficam no convite. Não inventar urgência, problema, exclusividade ou resultados para aumentar a curiosidade.

A V13 é manual, exige `detalhe_instagram` e `gancho_curiosidade` e tem atribuição própria nas métricas. A primeira mensagem de confirmação fica no controle de abordagem do lote e não entra como envio de convite no denominador da taxa de clique. A mensagem com link só recebe confirmação de envio depois de ser observada no canal. Registre resposta, etapa e próximo passo; o acompanhamento posterior deve respeitar as autorizações e o que a pessoa efetivamente fez ou perguntou.

As dez variações originais e os registros V11/V12 já enviados permanecem no histórico. A distribuição automática continua limitada às dez opções originais.

Implementação solicitada em 13/12/2026. A apresentação usa somente **Sou a Tessa Valcour.**, conforme a preferência mais recente do usuário. As dez variações em português terminam com **Por isso, criei esse convite especialmente para você:** e o link individual. Há versões equivalentes em inglês e francês, respeitando o idioma do convite.

## Preparar e enviar

Em **Operação → participação → Convite e pagamento**, preencha o perfil do Instagram, a publicação ou bio de origem, confirme o vínculo do perfil com o contato e descreva o fato observado. Os textos devem estar no idioma da mensagem. O sistema utiliza os dados inseridos ou importados; não consulta automaticamente o Instagram nem infere biografia pelo nome ou pelo telefone.

Os detalhes adicionais habilitam as variações: publicação específica, criação de projeto, frase exata, conquista recente, conhecimento compartilhado, comunidade, possível pauta, matéria para apresentar o trabalho, recomeço e versão curta. Uma pauta é apresentada como sugestão da equipe. Selecionar uma variação sem os fatos necessários impede a geração. A opção automática distribui entre as variações elegíveis menos utilizadas no mesmo idioma, sorteando os empates. A elegibilidade limita a comparação; não é um experimento aleatório com públicos idênticos.

Confira a mensagem, copie ou abra no WhatsApp e, depois de encaminhá-la, marque **Enviei esta mensagem** e **Confirmar envio realizado**. O sistema não envia mensagens. Copiar, exportar CSV ou abrir o WhatsApp não confirma envio. Após a confirmação, texto, fonte e variação ficam preservados para atribuição. Cada participação possui uma mensagem de abordagem; não se faz rodízio sobre a mesma pessoa.

### Verificação obrigatória imediatamente antes de enviar

Por instrução do usuário em 14/12/2026, confira o link no **texto final que será enviado**, inclusive após copiar ou editar no WhatsApp. Ele deve estar ativo, corresponder à pessoa e à mensagem preparada e não conter o parâmetro `preview`. Consulte o convite pela API ou painel privado; não abra a página real para realizar essa checagem.

Confirme também que os testes preservaram o estado esperado. Para o primeiro envio: envelope fechado (`sealed`), oferta inicial (`offerIndex=0`, €147), sem aceite, capa ou pagamento marcados por teste. Compare aberturas e avanços com o registro anterior à conferência.

**Se um teste alterou o estado, restaurá-lo antes do envio é obrigatório.** Salve uma cópia anterior à correção, restaure somente as alterações de teste e repita a verificação. Preserve o mesmo token, a carta personalizada, a mensagem e a variação. Registre a restauração no histórico. Ações reais do destinatário, inclusive em reenvios, devem permanecer preservadas.

## Importação em lote

O CSV mínimo continua sendo `nome;telefone`. Para preparar mensagens automaticamente no lote, acrescente `instagram;fonte_instagram;identidade_confirmada;observacao_instagram`. Use `sim` na confirmação somente após verificar o vínculo. A observação completa “Vi no seu Instagram que…”. Campos opcionais: `variacao` (`auto` ou `V01`–`V12`), `detalhe_instagram`, `projeto`, `finalidade`, `frase`, `conquista`, `conhecimento`, `iniciativa`, `acao`, `pauta`, `recomeco`.

```csv
nome;telefone;instagram;fonte_instagram;identidade_confirmada;observacao_instagram;variacao;frase
Pessoa de Exemplo;+351900000001;https://www.instagram.com/exemplo/;https://www.instagram.com/p/exemplo/;sim;você criou um projeto de confeitaria;V03;Cada receita tem uma história
```

Exemplo fictício. Dados incompletos ou inválidos impedem a importação inteira, preservando a conferência antes de criar o lote. No resultado, abra **Personalizar mensagem** ou **Conferir mensagem**. A exportação inclui mensagem completa, variação, confirmação do envio e primeira abertura. O link contido na mensagem é o link medido; o link comum do convite preserva compatibilidade, mas não gera atribuição a uma mensagem.

## Métricas

Em **Resultados das mensagens**, consulte as variações e filtre por idioma. A taxa é **convites com abertura única / envios confirmados**. Sem envio confirmado, a taxa aparece vazia. Atualizar a página do destinatário não acrescenta cliques. Uma abertura anterior à confirmação manual é preservada e só entra na taxa quando o operador confirma o envio.

A visita é registrada por POST quando o convite é carregado com JavaScript e exibido numa aba visível. GET, pré-busca HTML e agentes conhecidos de prévia/crawler não registram visitas. Links da equipe usam `preview=1` e não contam visitas nem avanços. Na prévia, envelope, carta, apresentação, valores, recusa, capa e aceite são simulados somente na aba. A API recusa ações marcadas como prévia, protegendo também páginas antigas ainda abertas. Recarregar reinicia apenas a simulação; o estado, a revisão e as métricas do destinatário permanecem intactos. A prévia não abre conversa de pagamento nem libera acessos reais. O link público, por si só, não identifica a pessoa física que o abriu; encaminhamentos podem gerar a primeira visita. Bloqueio de JavaScript ou falha de rede pode impedir o registro. Não há cookies de terceiros, pixels ou registro de IP para medir cliques.

Avanço é a primeira ação válida dentro do convite pelo link da mensagem. Aceite e pagamento refletem o estado da participação com envio confirmado. As métricas são acumuladas; comparar públicos semelhantes e períodos equivalentes continua sendo responsabilidade da operação. Não há seleção automática de vencedora com poucos dados.

## Persistência e compatibilidade

Mensagens e métricas ficam em `outreach_messages`, no SQLite privado. Os tokens recuperáveis usam AES-256-GCM e a chave privada já utilizada pelos lotes, `batch-key.bin`. Preserve a chave nos backups. O histórico de eventos registra a variação e a origem, sem tokens. Informações de pesquisa não são expostas pela API pública do convite ou pelo catálogo. O novo link aponta para a mesma participação; substituir o link da participação também revoga o link da mensagem. Métricas históricas de envios confirmados permanecem preservadas. A telemetria não altera a revisão editorial nem os valores ou estados do fluxo.

A pedido do usuário, o teste inicial usa somente Zilvone e preserva o endereço de convite já informado. A lista de 50 contatos não foi importada. Ao preparar pela API, `existingToken` pode vincular a mensagem ao convite atual da mesma pessoa; um token de outro convite é recusado. Editar um rascunho preserva seu endereço. A ação `invitation-copy` altera a carta sem substituir o link.

## Variação escolhida para a Zilvone

A opção “A pessoa por trás do projeto” foi acrescentada como V11, em uma única mensagem. O gancho vem antes da apresentação; a assinatura termina em “Eu sou a Tessa Valcour, da OZQARA, e criei esse convite especialmente para você:”. Exige o nome do projeto verificado e fica disponível por escolha manual. As dez variações originais continuam na distribuição automática. A abordagem em duas etapas foi adiada a pedido do usuário.

Para conferir o conteúdo, use **Prévia do convite** na mensagem preparada ou acrescente `&preview=1` ao endereço individual existente. O aviso “Prévia de conferência” identifica o modo isolado. O texto também pode ser lido no painel em **Editar a carta dentro do convite**.

## Abordagem específica escolhida — 14/12/2026

A V12, **Fato específico e proposta editorial**, começa por um fato com sua origem, propõe o tema da matéria e apresenta Tessa no fechamento. Exige `detalhe_instagram` como frase completa e `pauta` como complemento de “uma matéria sobre…”. A referência pode ser uma entrevista, uma publicação ou a bio; nunca atribua uma entrevista a quem não a deu. Há versões em português, inglês e francês. A V12 é manual, fica separada nas métricas e preserva as dez opções automáticas e os registros de mensagens já enviadas.
