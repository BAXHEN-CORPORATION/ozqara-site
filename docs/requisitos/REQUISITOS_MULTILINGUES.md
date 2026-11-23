# OZQARA — atendimento, aprovação e publicação em três idiomas

**ID:** REQ-I18N-001 · **Data:** 23/11/2026 · Europe/Lisbon.
**Estado:** requisito confirmado para construção; implementação das novas etapas pendente. Não é o item de Instagram adiado no backlog.

## 1. Definições recebidas

Leonardo acrescentou que a matéria será escrita e aprovada no idioma preferido do participante; a comunicação da Vila, inclusive validações, fotos, solicitações de ajustes e pendências, seguirá esse idioma. Depois, haverá publicação da matéria em três idiomas. Nas respostas de esclarecimento, confirmou:

- Idiomas de publicação: **português, inglês e francês** (`pt`, `en`, `fr`).
- Seleção automática pelo idioma do navegador para **a página da matéria e o PDF**.
- **Inglês como fallback** quando não houver idioma compatível.

Isso substitui a limitação anterior de português apenas para as matérias e seus PDFs. Não define, por si só, tradução integral de todas as páginas institucionais, um novo método de pagamento ou uma nova condição de participação.

## 2. Idioma do participante e idioma do leitor

| Contexto | Regra vigente |
| --- | --- |
| Atendimento privado | Usar a preferência registrada do participante; não sobrescrever pelo navegador de quem abre o site |
| Redação e aprovação | Escrever e apresentar a matéria ao participante em seu idioma preferido |
| Origem editorial | Preservar a versão aprovada e seu idioma como fonte das versões de publicação |
| Publicação | Disponibilizar a mesma matéria em português, inglês e francês, com PDF correspondente |
| Leitura pública | Selecionar página e PDF a partir do idioma do navegador, usando inglês quando não houver correspondência |

Exemplo: uma participante aprova a matéria em português. O acompanhamento permanece em português. Um leitor com navegador em francês vê a página e o PDF em francês; um leitor sem preferência compatível recebe a versão inglesa. Isso não muda a versão aprovada nem a preferência de atendimento da participante.

A preferência do participante deve ser confirmada e registrada. Mudá-la altera o atendimento seguinte, preservando mensagens, fontes e aprovações anteriores com seus idiomas reais. Se a pessoa preferir um idioma fora de PT/EN/FR, a operação precisa tratar a capacidade de atendimento; não aplicar silenciosamente o fallback de leitura à conversa privada.

## 3. Atendimento e responsabilidades da Vila

Um responsável da Vila acompanha cada participação no idioma preferido: acolhimento, perguntas, pendências, explicações de validação, créditos, legendas, ajustes de fotos/textos e apresentação da versão para aprovação. O mesmo requisito alcança mensagens automáticas de erro, recibos e lembretes enviados à pessoa.

O cadastro atual da [equipe](../../integrations/vila/team.json) já possui Acolhimento e Editorial. **Proposta de distribuição:** Acolhimento conduz a conversa; Editorial prepara a matéria, acompanha a aprovação e confere as traduções; a equipe humana resolve exceções. Não foi escolhido um nome específico para assumir cada participação, nem acionado um agente nesta rodada. Os perfis da Vila não significam que chamadas de modelo já estejam executando essas tarefas.

O idioma das telas internas da equipe é uma questão separada. Não precisa mudar por causa do navegador do leitor; qualquer conteúdo enviado ao participante deve respeitar a preferência da participação.

## 4. Percurso editorial proposto para atender ao requisito

1. Registrar a preferência e conduzir a coleta nesse idioma, aproveitando a Vila existente.
2. Preparar a matéria e as legendas no idioma do participante, mantendo restrições e fontes privadas fora do texto público.
3. Apresentar a versão identificada ao participante, receber ajustes e registrar a aprovação dessa versão. O recibo de entrega de materiais não substitui essa aprovação.
4. Fixar a versão aprovada como fonte. Se ela já estiver em PT, EN ou FR, reutilizá-la como versão desse idioma, sem produzir uma tradução desnecessária.
5. Criar as demais versões de publicação a partir dessa fonte. Preservar nomes, fatos, citações, créditos, restrições e autorizações aplicáveis.
6. Conferir as traduções e a diagramação, gerar os PDFs e relacionar cada artefato à matéria, ao idioma e à revisão de origem.
7. Publicar página e PDF coerentes em PT/EN/FR no lançamento, mantendo o endereço individual entregue após pagamento como entrada estável.

A pessoa não precisa aprovar três textos em idiomas que não domina. **Proposta operacional:** a equipe editorial responde pela fidelidade das traduções e sua liberação. Ferramenta/modelo de tradução, responsáveis e método de revisão ainda serão definidos; uma tradução produzida automaticamente não deve ser declarada revisada sem conferência.

Se a matéria-fonte mudar depois da aprovação, registrar nova revisão e reavaliar a aprovação aplicável. As traduções e PDFs que dependiam da revisão anterior ficam identificados como desatualizados até serem reconciliados. Não misturar versões de origem diferentes no conjunto publicado.

## 5. Seleção automática de página e PDF

**Regra confirmada:** idioma do navegador, com fallback para inglês. **Detalhamento proposto para implementação:** consultar as preferências na ordem apresentada, normalizar variantes regionais para os idiomas publicados e escolher a primeira correspondência disponível. `navigator.languages` fornece preferências ordenadas e identificadores de idioma; `navigator.language` pode ser usado como alternativa quando a lista não estiver acessível. [MDN — Navigator.languages](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/languages).

| Preferências informadas | Idioma de leitura esperado |
| --- | --- |
| `pt-BR` ou `pt-PT` | Português (`pt`) |
| `fr-FR` ou `fr-CA` | Francês (`fr`) |
| `en-GB` ou `en-US` | Inglês (`en`) |
| Lista `de-DE`, `fr-FR`, `en` | Francês, primeira correspondência suportada na lista |
| Somente `es-ES`, `de-DE` ou outro idioma não publicado | Inglês |
| Preferência ausente ou inválida | Inglês |

Sem correspondência ou sem uma variante publicada compatível, usar inglês. A versão inglesa precisa estar pronta para esse fallback. Se o PDF em inglês estiver indisponível por falha, informar indisponibilidade; não abrir um arquivo em português rotulado como inglês. O fallback de navegação não dispensa a entrega prevista em três idiomas.

Recomenda-se oferecer os links **Português · English · Français** para escolha manual. Essa é uma proposta de interface, adicional à seleção automática confirmada. Se adotada, respeitar um link de idioma escolhido explicitamente sem redirecioná-lo novamente por preferência do navegador.

O PDF possui idioma fixo após gerado. A página deve encaminhar ao arquivo correspondente; não se espera que um PDF já aberto troque de idioma sozinho. O idioma do PDF, seus metadados e o rótulo da página devem concordar.

## 6. URLs, PDF e catálogo

- Manter um identificador da matéria e uma participação editorial, com variantes PT/EN/FR; não cadastrar três participantes ou três matérias independentes.
- Preservar o link individual de espera como entrada estável antes e depois do lançamento. A seleção de idioma leva às variantes da mesma matéria; não gera outra URL comercial de participação.
- Definir o contrato das variantes de URL antes de construir. **Proposta:** entrada neutra estável e endereços explícitos para cada idioma, que possam ser abertos diretamente, compartilhados e acessados sem detecção automática.
- No site estático, disponibilizar as variantes no build. A detecção no navegador pode ser uma melhoria sobre uma entrada inglesa com links de idioma utilizáveis sem JavaScript. Não exigir backend apenas para escolher o idioma.
- Associar título, resumo, legendas e link do PDF ao idioma da página. A extensão das traduções a perfis, assuntos, busca, Início e demais páginas institucionais ainda deve ser delimitada.
- Preparar relações entre as versões localizadas, metadados e indexação. O Google documenta indicação de variantes por `hreflang` em HTML, cabeçalhos ou sitemap; isso é uma recomendação técnica de publicação, não uma nova entrega editorial. [Google Search Central — versões localizadas](https://developers.google.com/search/docs/specialty/international/localized-versions).
- O PDF da matéria deve possuir versão nos três idiomas. Ainda é preciso decidir se haverá também três PDFs completos da edição. Onde houver link para página de edição, registrar a página correta em **cada** PDF: uma tradução pode alterar o número de páginas.
- Preservar as autorizações e os créditos aplicáveis às versões traduzidas. Os textos de autorização ainda precisam explicitar os usos editoriais definidos; não presumir uma autorização ausente a partir da existência da tradução.

## 7. Registros necessários — proposta de modelo

| Registro | Informação mínima |
| --- | --- |
| Participação | Preferência de atendimento, responsável da Vila e histórico de alterações |
| Matéria-fonte | ID da matéria, idioma, revisão, texto e referências dos materiais utilizados |
| Aprovação | Participante/responsável autorizado, idioma, revisão exata, manifestação, data e origem |
| Variante de publicação | Matéria, idioma, revisão-fonte, estado, responsável e registro de revisão da tradução |
| PDF | Idioma, revisão-fonte, arquivo, hash, páginas, data de geração e conferência |
| Projeção pública | Estado de lançamento, URLs das variantes, PDF correspondente e metadados públicos autorizados |

Estados candidatos para as variantes: `pendente`, `em_traducao`, `em_revisao`, `pronta`, `desatualizada`, `publicada`. São uma especificação a implementar; não correspondem a tabelas ou comandos já existentes na Vila.

## 8. O que já existe e o que falta

**Conferido no código local:** `locale` por caso em [domain.py](../../integrations/vila/domain.py), mensagens-base PT/EN/FR em [locales.json](../../integrations/vila/locales.json), seleção de idioma no [adaptador Telegram](../../integrations/vila/telegram.py), responsáveis por função em [team.json](../../integrations/vila/team.json) e preservação de eventos/versões. O [README da Vila](../../integrations/README.md) registra implantação e verificações anteriores. Não foi feita consulta ao serviço ou à VPS nesta rodada.

**Por acrescentar/verificar:** cobertura integral do idioma em toda mensagem ao participante, redação e aprovação do texto final, revisão-fonte estável, traduções vinculadas, revisão editorial das traduções, PDFs nos três idiomas, páginas localizadas e resolução automática com fallback. O fluxo atual de coleta declara aprovação editorial/publicação como etapas separadas; o recibo não cobre essas novas etapas.

Nenhum código, configuração de idioma de participante, agente, mensagem externa, publicação ou serviço foi alterado por esta documentação.

## 9. Critérios de aceite futuros

1. Participante PT, EN ou FR recebe perguntas, pendências, orientações de fotos, ajustes e aprovação em sua preferência registrada.
2. Navegador de um leitor em outro idioma não altera atendimento ou aprovação do participante.
3. Aprovação aponta para o texto e a revisão exatos no idioma do participante; recibo de coleta não conta como aprovação da matéria.
4. O conjunto de publicação contém versões PT/EN/FR derivadas da fonte aprovada e seus PDFs, sem duplicar a participação.
5. Alteração da fonte invalida o estado de prontidão das derivações afetadas até nova conferência.
6. Os casos de seleção da tabela resultam em página e PDF no mesmo idioma; ausência de correspondência usa inglês.
7. A entrada pública funciona sem preferência detectável, e os links explícitos de idioma continuam acessíveis.
8. PDFs são conferidos separadamente quanto a idioma, acentos, legibilidade, cortes, créditos e paginação. Um arquivo existente não significa diagramação aprovada.
9. O link individual de espera continua válido após o lançamento e dá acesso às variantes da mesma matéria.
10. Notas privadas, autorizações internas e dados financeiros não vazam nas traduções, metadados ou PDFs.

Este é um roteiro de aceite, não uma suíte executada. Na rodada atual houve apenas leitura do código pertinente, atualização documental e consulta às referências oficiais de navegador/indexação.

## 10. Pendências específicas para implementação

Definir responsável editorial e ferramenta de tradução; forma de registrar aprovação final; variante editorial de português/inglês/francês; montagem dos PDFs completos da edição; convenção de URLs; escolha manual de idioma e eventual persistência; cobertura das demais páginas e da busca; redação das autorizações para os usos definidos. Os idiomas **PT/EN/FR**, a aprovação no idioma preferido e a seleção de **página + PDF** com fallback inglês já estão confirmados.
