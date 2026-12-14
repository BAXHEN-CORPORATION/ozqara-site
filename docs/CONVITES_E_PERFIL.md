# Convites em lote e perfil do participante

13/12/2026. Leonardo aprovou expressamente o fluxo local existente e solicitou estes ajustes. A aprovação não abrange implantação externa, copy/termos definitivos ou o aceite visual das novas telas.

## Preparação dos convites

Em **Operação → Convites em lote**, o operador pode colar nomes (um por linha), colar uma tabela do Excel ou importar um arquivo UTF-8 `.csv`, `.tsv` ou `.txt`. Até 1000 pessoas por lote, ampliado para comportar listas de contatos maiores que 200. Não há upload de matérias pelo site.

O cadastro individual e o lote precisam do nome e do idioma; a mensagem específica é opcional. No lote, idioma e mensagem padrão valem quando não há valor na linha. Sem mensagem específica, o convite usa a apresentação da revista. Área de atuação e assuntos não são pedidos ao operador nem inferidos para personalizar a carta.

Exemplo de CSV:

```csv
nome;idioma;mensagem
Ana Silva;pt;
Marie Dupont;fr;Foi um prazer conhecer o seu percurso.
```

Idiomas aceitos: `pt`, `en`, `fr`. CSV aceita ponto e vírgula ou vírgula com cabeçalho; tabelas aceitam tabulações. Cabeçalhos aceitos: nome/name/nom, telefone/phone/telephone/numero/número, idioma/locale/language/langue e mensagem/message/reason. Aspas podem proteger separadores e quebras de linha. Numa lista simples, uma vírgula no nome é preservada. Nome: 2–120 caracteres; mensagem: até 800. Colunas desconhecidas, linhas inválidas ou mais de 1000 pessoas impedem a geração inteira.

Também é aceito um CSV mínimo com **nome;telefone**. Nesse caso, idioma e mensagem seguem os padrões escolhidos na tela. Telefone é opcional para listas antigas de nomes; quando fornecido, deve conter `+`, código do país e 8–15 algarismos no total, com primeiro algarismo diferente de zero. Espaços, parênteses, pontos e hífens são removidos; prefixo `00` vira `+`. Não há inferência de código do país. Essa verificação é de formato, sem consulta à existência do número ou à disponibilidade no WhatsApp.

O telefone acompanha a pessoa na prévia, no cadastro privado, no resultado do lote e na exportação CSV. Não aparece no convite, no catálogo ou no perfil público; o campo público de contato continua separado e depende de autorização. Observações de origem não são copiadas para a mensagem do convite. Na preparação local da lista Zilvone, foram mantidos 308 contatos com nome, telefone internacional e sem alertas de identificação na origem; foram excluídos 136 sem nome, 5 sem telefone e 15 identificações marcadas como cortadas/incertas. O original foi preservado, assim como nomes iguais associados a números diferentes. O novo CSV contém apenas as duas colunas solicitadas.

O operador confere uma prévia antes de gerar. Nomes iguais, ignorando caixa, acentos e espaços repetidos, exigem confirmação de que se trata de pessoas distintas. Isso não constitui identificação ou fusão de cadastros. Repetir o mesmo pedido após falha de rede recupera o mesmo lote; alterar a lista prepara um novo pedido. A criação do lote inteiro usa uma transação: se uma inclusão falhar, nenhuma participação desse lote permanece criada.

Cada linha recebe um token imprevisível associado ao cadastro daquela pessoa. Não se usa o nome no endereço para identificar alguém. O convite abre diretamente com o nome correspondente, começa sempre em €147 e mantém a progressão de ofertas aprovada. Não há envio automático: o operador copia os nomes e links ou baixa o CSV para encaminhar pelo WhatsApp.

O histórico recupera os links depois de recarregar ou reiniciar o serviço. Links substituídos na participação aparecem como substituídos e não entram na cópia dos links ativos. O CSV inclui uma coluna de estado; não enviar links substituídos. O lote não cria pagamento, grupo, recibo ou permissão de publicação.

Os resultados recuperáveis ficam cifrados no banco privado. A chave `private/batch-key.bin` precisa acompanhar o banco na cópia privada de segurança; perdê-la impede recuperar esses links pelo histórico. O sistema não substitui silenciosamente uma chave ausente ou inválida. Tokens não são registrados nos eventos nem entram no Git. Histórico, resultados e CSV exigem sessão do operador; alterações também exigem proteção de origem e CSRF.

## Apresentação da revista antes da proposta

O convite segue envelope → carta personalizada → significado do nome OZQARA e apresentação da revista → contribuição de €147 → aceite e conversa de pagamento. Logo após a carta, a apresentação começa pela explicação da identidade: **OZ — força; QARA — chamar, erguer a voz**, culminando em **Força que encontra voz**. Esse é o sentido adotado pela marca e já usado no manifesto da página inicial; não foi acrescentada uma alegação de tradução literal ou de origem linguística.

A seguir, a mesma tela explica o que é a revista digital, seu propósito de registrar trajetórias e criar conexões, a produção com aprovação do participante, as versões PT/EN/FR e o catálogo enquanto o site estiver no ar. Não contém preços ou descontos. Não anuncia datas, tiragem, audiência ou alcance que ainda não foram definidos.

A apresentação tem conteúdo em português, inglês e francês e estado persistente `introduced`; recarregar não a substitui pela oferta. Ao entrar nessa tela, a rolagem retorna ao início e o foco vai para o título que explica o nome. O botão **Conhecer a revista** aparece depois da carta; a apresentação leva à proposta de participação. As telas de proposta e de espera pelo pagamento seguem sem repetir esse botão. A API ainda aceita `offer` a partir de `opened` para clientes antigos já carregados; as interfaces novas seguem a apresentação. Não se trata de confirmação de leitura ou de aceite de termos.

Toda mudança de etapa do convite retorna ao topo e coloca o foco no título da nova tela, incluindo carta, apresentação, proposta, aceite, confirmação de pagamento e despedida. A passagem à próxima contribuição também retorna ao topo. Esse comportamento vale no fluxo real e na prévia isolada. Atualizações da mesma etapa, como interesse em capa ou consulta de pagamento ainda pendente, preservam a posição de leitura.

## Perfil respondido na Vila

Após a confirmação manual do pagamento e o vínculo do grupo privado, a coleta nova segue: identidade → **área de atuação** → **assuntos da matéria** → contexto/atuação → relato → restrições → fontes, além das fotos e autorizações já previstas. Os detalhes de texto não podem ser respondidos por comando explícito antes de área e assuntos.

As perguntas e os avisos de validação desses campos existem em PT/EN/FR, conforme o idioma de atendimento. Cada resposta mantém texto original, versão e origem na Vila. Não há preenchimento pelo operador no convite.

| Campo           | Validação                                                                                                           | Destino                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Área de atuação | Texto de 2 a 100 caracteres, após remover espaços nas pontas                                                        | Perfil editorial e busca autorizada     |
| Assuntos        | 1 a 12 assuntos, separados por vírgula, ponto e vírgula ou quebra de linha; 2–60 caracteres cada e até 800 no total | Temas do catálogo e da busca autorizada |

Assuntos repetidos são normalizados para comparação, preservando a grafia da última ocorrência; as respostas originais continuam no F02. Ausência ou resposta inválida mantém a coleta pendente. Os campos são `answers.area.text` e `answers.topics.text`, separados dos metadados `subjects` de uma fotografia, que identificam quem aparece na imagem.

No recebimento de um F02 verificado, o site registra área, assuntos e data de recebimento do perfil. A redação dos novos cadastros permanece bloqueada até essa etapa. A tela de redação exibe a origem do perfil como resposta do participante na Vila. Mudar efetivamente área ou assuntos após a redação invalida a aprovação, o link de revisão, as traduções e a publicação dependentes; reimportar as mesmas respostas preserva a aprovação.

Compatibilidade: cadastros e coletas anteriores, sem o marcador novo, preservam o comportamento antigo. Não são inventadas respostas do participante nem retiradas matérias já publicadas apenas por esta atualização. Em nova coleta, aplicam-se as perguntas de perfil. A demonstração contém respostas fictícias identificadas para exercitar o percurso local; não comprova entrevista real.

## Backlog — edições anteriores

Reutilizar área e assuntos conhecidos de participações anteriores fica para uma próxima etapa. Será necessário relacionar a pessoa por uma identidade confiável e apresentar os dados para confirmação/atualização no atendimento. Não associar participações automaticamente só pelo nome nem tratar informação antiga como resposta atual. Este recurso não foi implementado nesta versão. O backlog de Instagram continua separado em `requisitos/BACKLOG.md`.
