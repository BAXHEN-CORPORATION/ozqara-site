# OZQARA — overview para construção do site

**Data:** 23/11/2026 · Europe/Lisbon. **Estado:** consolidação documental, sem implementação ou publicação nesta rodada.

## 1. Ponto de partida

Já temos uma base consistente de produto, identidade, navegação, desenho e operação. O site público ainda precisa ser programado e integrado à Vila editorial existente. Foram encontrados documentos, protótipos de design, scripts de verificação e o código do piloto em `village/`; não foi localizado um projeto executável Next.js do site público nas bases verificadas.

**Correção desta consolidação:** a primeira versão do overview considerou o planejamento antigo i005, mas deixou de incluir a implementação posterior da Vila nesta pasta. Seu README registra implantação na VPS em 19/11/2026. A existência do código foi conferida; disponibilidade na VPS e funcionamento atual não foram testados nesta rodada.

Este overview trata da OZQARA (`revista-nova`) e de seu percurso planejado para a primeira edição digital (`revista-nova-e01`). Não altera os outros projetos editoriais desta pasta. Nas fontes dessa edição, o controle de recebimento continua preparado, sem participantes ou materiais reais registrados; isso não afirma ausência de materiais em outros projetos.

## 2. O que já temos

| Frente | Material disponível | Situação para construção |
| --- | --- | --- |
| Propósito e posicionamento | Manifesto, assinatura “Força que encontra voz.” e ideia de uma história que continua encontrável | Base definida; copy final das ofertas e mensagens pendente |
| Identidade visual | Base v002, paleta, fontes, tokens e exemplos de composição | Direção aprovada; lettering/logotipo final separado |
| Site público | Plano w001: páginas, rotas, navegação, busca, conteúdo e critérios de aceite | Especificado; aplicar as revisões posteriores à coleta |
| Design do site | d003, aprovado em 06/11/2026, com telas e estados de interação | Base aprovada; coleta antiga superada e variações multilíngues ainda precisam ser desenhadas/revisadas |
| Convite | Jornada personalizada, envelope animado, ofertas em sequência e interesse em capa | Regras centrais definidas; copy e condições comerciais finais pendentes |
| Design do convite | Protótipo cd004, de 15/11/2026 | Em avaliação, sem aprovação; anterior a i004/i005 e precisa de atualização |
| Pagamento e pós-pagamento | i004: pagamento externo, confirmação pela equipe, cartão e URL de espera | Decidido; falta implementar o registro e a liberação dos acessos |
| Captura editorial | Plano i005 e piloto implementado em `village/`, com grupo privado por participante, equipe e bot | Código disponível; README registra implantação na VPS; integração ao site e cobertura integral do novo requisito ainda pendentes |
| Validação e arquivo | Regras V01–V20, fila, versões, relatórios, autorizações e exportação F02 presentes no piloto | Verificações anteriores registradas na Vila; novo fluxo de tradução/PDF ainda precisa de validação própria |
| Idiomas | [Requisito confirmado em 23/11](REQUISITOS_MULTILINGUES.md): matérias e PDFs em português, inglês e francês; atendimento e aprovação no idioma preferido | A Vila já possui idiomas de atendimento; faltam versões editoriais, aprovação da matéria, traduções, PDFs e seleção de leitura |
| Edição digital | Protótipo de layout l001 e estudos de capa; estrutura editorial de recebimento | Referências disponíveis; edição real, capa final e conteúdo publicado dependem da produção editorial |
| Instagram | Proposta de conferência individual de curtida e compartilhamento | [Backlog adiado](BACKLOG.md), fora da primeira entrega |

A aprovação d003 está em um registro posterior próprio. O README histórico do desenho ainda diz “em avaliação”; esse texto antigo não anula a aprovação. A aprovação cobre o desenho, não a implementação, os textos legais, o conteúdo real ou a publicação.

## 3. Jornada vigente

1. **Convite pelo WhatsApp.** Mensagem específica quando houver informações verificadas sobre a pessoa; alternativa genérica quando não houver. O link abre o convite com seu nome, sem inventar trajetória ou motivo de seleção.
2. **Experiência do convite.** Envelope animado e revelação em etapas, com a identidade da OZQARA. Apresentar a edição, o valor da participação e a presença no catálogo pesquisável enquanto o site estiver no ar. Copy final ainda será trabalhada.
3. **Oferta.** Exibir somente **€147**. A recusa por valor revela **€97**; outra recusa revela **€47**; a recusa final encerra com agradecimento. Não anunciar descontos futuros, mostrar tabela de preços ou oferecer um botão para descobrir outra condição. Cada aceite segue pelo valor apresentado, sem revelar os seguintes. A participação editorial é a mesma nas três faixas.
4. **Pagamento fora do sistema.** Mensagem pronta no WhatsApp com referência do convite e valor aceito. A equipe combina transferência bancária ou Pix e confere o recebimento. Não haverá nova escolha de checkout no site; abrir a conversa ou apresentar comprovante não confirma o pagamento por si só.
5. **Pagamento confirmado.** Registrar a confirmação e liberar cartão de presença, **URL individual de espera imediatamente**, sem aguardar os materiais, e acesso ao grupo privado do Telegram. O download do cartão não deve ser necessário para seguir a jornada. A peça compartilhável não expõe preço nem acesso privado.
6. **Materiais pelo Telegram.** Um grupo privado para cada participante, com equipe e bot. Um responsável da Vila conduz solicitações, pendências, ajustes de texto/fotos e validações no idioma preferido da pessoa. O assistente solicita história, textos, fotos, créditos, legendas e autorizações, acompanha pendências e recebe correções. O participante não preenche um portal de upload nem monta ZIP.
7. **Produção editorial.** Preservar os arquivos, documentar validações e separar texto público de notas internas. A matéria é escrita e submetida à aprovação do participante em seu idioma preferido, com acompanhamento da equipe. A versão aprovada origina as versões de publicação em português, inglês e francês, com os respectivos PDFs. **Quem pagou e entregou todos os materiais recebe a matéria**: a revisão editorial prepara a entrega e não cria uma nova seleção comercial.
8. **Lançamento.** A mesma URL de espera passa a apresentar a matéria e o acesso à leitura. Página da matéria e PDF seguem o idioma do navegador, com fallback para inglês. A participação publicada entra no catálogo; perfil e contatos aparecem conforme as autorizações. Antes disso, a espera pode ser genérica se não houver permissão para divulgar nome ou foto.
9. **Encerramento.** Após a edição concluída, preservar interações, originais, relatórios e autorizações em arquivo editorial independente, conferir a cópia de segurança e a recuperação. Só então o responsável pode encerrar, arquivar operacionalmente ou excluir o grupo. A URL da matéria permanece. O bot sair do grupo não equivale a excluí-lo; arquivar a conversa na lista de uma conta não arquiva o grupo para todos.

**Capa:** trilha separada de manifestação de interesse, avaliação editorial e eventual proposta adicional. Não há presença garantida, valor adicional definido ou alteração automática da participação principal.

## 4. Páginas e funções públicas

| Página / rota prevista | Função |
| --- | --- |
| Início `/` | Propósito da revista, manifesto, edição em destaque e contato real quando definido |
| Edições `/edicoes/` | Histórico de edições e entrada do Conecte-se |
| Edição `/edicoes/[edicao]/` | Capa, apresentação, sumário e leitura gratuita do PDF; montagem da edição completa por idioma ainda a definir |
| Matéria `/edicoes/[edicao]/[materia]/` | Página-resumo em PT/EN/FR, pessoas, assuntos e PDF no mesmo idioma; contrato das variantes de URL ainda a definir |
| Pessoa `/pessoas/[pessoa]/` | Perfil, matérias e contatos autorizados; somente pessoas das matérias publicadas |
| Assuntos `/assuntos/` e `/assuntos/[assunto]/` | Índice navegável por tema, inclusive sem usar a busca |
| Privacidade `/privacidade/` | Uso dos dados, autorizações e canais da operação vigente |
| Convite individual | Experiência comercial por link; contrato da rota e do acesso ainda a consolidar |
| URL de espera → matéria | Endereço estável entregue após confirmação do pagamento e mantido no lançamento |

O plano de leitura mantém **resumo na página + leitura em PDF**, agora com versões da matéria em **português, inglês e francês**. Não foi definida a republicação integral de cada matéria em HTML. O contrato deve manter a URL de espera estável e relacionar cada versão ao PDF e à paginação do mesmo idioma. O PDF da matéria deve existir nos três idiomas; a composição adicional de três PDFs completos da edição continua a definir.

O **Conecte-se** pesquisa pessoas e matérias por nome, área, descrição e assuntos, com sinônimos e URL de busca compartilhável. Não é um cadastro aberto de leitores. O primeiro índice é por assunto; filtro por país fica para depois. As traduções devem permanecer associadas à mesma pessoa/matéria, sem criar três participações. As matérias e seus PDFs em PT/EN/FR integram o escopo atual; tradução integral das demais páginas institucionais e da busca ainda precisa de delimitação. A leitura é gratuita, sem cadastro. As páginas de edição e matéria não terão botão próprio “Baixar”; o leitor de PDF do navegador oferece essa função.

**Idioma do participante e idioma de leitura são independentes.** A preferência registrada na participação governa a comunicação e a aprovação; a preferência do navegador governa a página pública e o PDF. O fallback para inglês é de leitura, não uma troca automática do idioma de atendimento. Regras, exemplos e critérios de aceite estão em [Requisitos multilíngues](REQUISITOS_MULTILINGUES.md).

Antes da primeira publicação, mostrar “primeira edição em preparação”, sem pessoas ou edições demonstrativas apresentadas como reais. O conteúdo do grupo, os materiais recebidos e os registros de pagamento não pertencem às páginas públicas.

## 5. Base visual e técnica

**Visual aprovado:** marfim `#F7F4EE`, vinho `#6F263D`, carvão `#232321` e dourado de apoio `#B49A62`; Source Serif 4 e Source Sans 3. Implementar a linguagem aprovada com componentes e tokens reutilizáveis. O estudo tipográfico do nome permite avançar no layout sem tratar o lettering como final.

**Site público — decisão registrada:** Next.js App Router com exportação estática, TypeScript estrito e pnpm. O plano propõe CSS Modules, fontes locais, esquemas de conteúdo e MiniSearch. As versões das dependências ainda serão fixadas na implementação; as bibliotecas ligadas ao antigo ZIP/rascunho não são necessárias para o percurso atual.

**Serviço Telegram — implementação posterior ao plano:** a [Vila editorial](../../integrations/README.md) usa Python 3.13, SQLite WAL, fila persistente e arquivos privados. Há idioma por caso e mensagens-base em PT/EN/FR, com comando de alteração de idioma. O README registra transporte e consumidores na VPS. TypeScript/grammY/PostgreSQL/Docker eram sugestões de i005, não uma obrigação de reescrever o piloto. Revisar a cobertura das mensagens ao participante e acrescentar aprovação editorial, versões traduzidas e artefatos de publicação; o recebimento da coleta não significa aprovação da matéria.

**Integração ainda por fechar:** o site estático não recebe webhooks nem mantém sozinho o estado de pagamentos, convites e casos editoriais. Precisamos definir como a operação confirma pagamento, vincula convite/participação/grupo e provisiona a URL de espera. Essa página pode ser gerada por publicação controlada ou servida por um componente dinâmico; a escolha continua aberta. Isso não exige, por si só, abandonar a exportação estática das páginas públicas.

Nos arquivos, separar recebimento, validação técnica, adequação editorial e autorização. O piloto já contém registros de origem, SHA-256, validação de formato/abertura, versões e relatórios. Aprovação técnica não comprova autoria ou direitos. Os 32 casos de i005 são o roteiro original; o README da Vila registra verificações posteriores de implementação e migração. Nenhum desses registros comprova o novo fluxo multilíngue, ainda não implementado nem testado nesta rodada.

## 6. Decisões e trabalhos pendentes

| Pendência | Necessária para |
| --- | --- |
| Atualizar e revisar o desenho do convite após i004/i005 | Implementar o pós-pagamento e a entrada no Telegram sem reproduzir o fluxo antigo |
| Fechar copy, entregas comerciais, prazos, capacidade, faturação, cancelamento e casos de não entrega | Usar o convite comercial com participantes reais; a sequência de preços já está definida |
| Definir número da OZQARA, conta recebedora e operação de confirmação | Realizar o pagamento externo e liberar a participação correta |
| Definir domínio, hospedagem e mecanismo de criação/atualização da URL de espera | Publicar o site e entregar links válidos após pagamento |
| Consolidar registros e identificadores entre convite, confirmação, grupo e matéria | Manter a mesma participação do primeiro contato ao lançamento |
| Implementar o [requisito multilíngue](REQUISITOS_MULTILINGUES.md): aprovação no idioma da pessoa, versões PT/EN/FR, PDFs e seleção pelo navegador | Publicar a matéria nos três idiomas e manter página/PDF coerentes, com fallback em inglês |
| Fechar textos de autorização, privacidade, acesso e retenção para WhatsApp/Telegram/arquivo editorial | Captura real e projeção pública dos dados autorizados |
| Conferir configuração real do piloto: materiais, limites, lembretes, exceções, permissões e cobertura de idioma do bot | Aproveitar a Vila existente e preparar atendimento real e aprovação da matéria |
| Confirmar assuntos iniciais, conteúdos, imagens, contatos autorizados e PDF final | Alimentar o catálogo real e lançar a edição |
| Escolher capa e concluir marca final | Finalização editorial/visual; são decisões distintas do desenho aprovado do site |

As telas de coleta/ZIP de w001/d003 e a antiga ordem W3–W5 ficam como histórico. A regra DW09 de português apenas foi substituída para matérias e PDFs pelo requisito de 23/11/2026. A política de privacidade deve refletir Telegram, armazenamento da equipe e os usos/traduções editoriais definidos, em vez de simplesmente reaproveitar o texto de rascunho local e ZIP.

## 7. Ordem sugerida para construir

Esta é uma recomendação de execução, não um novo aceite de escopo ou prazo.

1. **Consolidar o contrato da participação e dos idiomas.** Ajustar o desenho do convite e fechar estados e identificadores de pagamento, grupo, aprovação, traduções e URL de espera. Isso evita implementar integrações incompatíveis.
2. **Criar a base do site público.** Componentes do d003, tokens v002, navegação móvel, Início, Privacidade e estado de edição em preparação.
3. **Implementar convite e pós-pagamento mínimo.** Ofertas e recusas, WhatsApp com valor correto, registro da confirmação pela equipe, cartão, URL de espera e orientação de entrada no grupo. Pode usar operação assistida no primeiro piloto.
4. **Estender e ensaiar a Vila existente.** Um caso demonstrativo completo: grupo, perguntas, anexos, validações documentadas, correções, aprovação da matéria no idioma da pessoa, exportação e restauração. Reaproveitar o código e os registros existentes, com dados fictícios identificados como teste.
5. **Preparar publicação multilíngue e catálogo.** Revisão das traduções, PDFs PT/EN/FR, resumos, perfis autorizados, assuntos, busca, idioma de leitura e transição da URL de espera. Pode avançar com conteúdo demonstrativo separado enquanto a equipe produz a edição.
6. **Ensaiar a operação completa e lançar.** Confirmar o percurso pagamento → grupo → materiais → aprovação → versões/PDFs → mesma URL, acessibilidade e uso em celular; conferir disponibilidade e cópias de segurança da operação na VPS. Publicar apenas conteúdo real aprovado.

**Instagram permanece no backlog** e não bloqueia convite, pagamento, captura ou publicação.

## 8. Fontes locais e limites da consolidação

As fontes continuam no repositório editorial anterior. Estes links são absolutos e locais:

- Base visual: [v002](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/visual/ozqara/v002/BASE_VISUAL.md) e [aprovação da direção](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/visual/ozqara/aprovacoes/v002-direcao.json).
- Site: [visão e decisões w001](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/plano/00_VISAO_E_DECISOES.md), [mapa de rotas](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/plano/01_MAPA_DO_SITE.md), [arquitetura planejada](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/plano/06_ARQUITETURA_TECNICA.md) e [aprovação d003](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/design/aprovacoes/d003-desenho.json).
- Convite: [i002 — regras e jornada](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/i002/README.md), [i003 — catálogo, cartão e compartilhamento](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/i003/README.md), [i004 — publicação, link e pagamento](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/i004/decisoes.json) e [cd004 — desenho ainda em avaliação](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/desenho/cd004/README.md).
- Telegram: [i005 — plano completo](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/i005/README.md), [validações por arquivo](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/i005/02_VALIDACAO_E_EVIDENCIAS.md), [arquitetura local/VPS](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/i005/03_ARQUITETURA_LOCAL_E_VPS.md) e [operação, encerramento e aceite](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/web/convite/i005/04_OPERACAO_ENCERRAMENTO_E_ACEITE.md).
- Implementação posterior: [Vila editorial e registro da migração](../../integrations/README.md), [idiomas de atendimento](../../integrations/vila/locales.json), [domínio dos casos](../../integrations/vila/domain.py), [adaptador Telegram](../../integrations/vila/telegram.py) e [equipe da Vila](../../integrations/vila/team.json).
- Requisito novo: [atendimento, aprovação e publicação multilíngue](REQUISITOS_MULTILINGUES.md), originado das definições e confirmações de Leonardo em 23/11/2026.
- Edição: [layout aprovado l001](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/primeira-edicao/prototipo-layout/aprovacoes/l001-layout.json), [estudos de capa](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/primeira-edicao/capa/README.md) e [controle de conteúdo real da edição](C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista/primeira-edicao/conteudo-real/controle.json).

Nesta rodada foram conferidos registros, código pertinente e caminhos, e consolidada a precedência das decisões. Não houve alteração de código da Vila, consulta à VPS, implantação, cobrança ou URL real; nem ensaio de pagamento, captura ou publicação. As verificações históricas de design/documentação e os testes anteriores da Vila não substituem a validação do futuro site e da publicação multilíngue funcionando.
