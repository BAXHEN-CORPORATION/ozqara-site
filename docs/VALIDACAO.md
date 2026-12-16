# Validação local — OZQARA

## Prévia dos convites — 16/12/2026

Metadados Open Graph são produzidos no servidor e incluem nome do participante, descrição curta e imagem do convite fechado, em PT/EN/FR. A arte usa as fontes e cores da marca. A prévia não inclui carta, telefone, dados de pesquisa, preço ou situação de pagamento.

Passaram tipos, formatação dos arquivos alterados, build e 22 testes Node. O ensaio HTTP verificou nome com caracteres escapados, URL absoluta no domínio configurado, ausência de material privado, bytes e dimensões reais do PNG, limite de 600 KB, GET/HEAD, cache concorrente, estado e eventos preservados, links atribuídos às mensagens, convites inválidos e recusa da imagem antiga após mudar o nome. As regras de crawler mantêm o bloqueio de indexação geral. Os dois percursos Playwright afetados passaram, com metadados presentes na prévia, ausência de novos erros de hidratação e idiomas públicos preservados.

Os 22 testes passaram também na VPS antes de publicar `e4a6a56`. No domínio principal, o agente HTTP do WhatsApp recebeu título personalizado e imagem PNG de 1200 × 630, com 73.762 bytes. A imagem foi baixada e inspecionada; a projeção real da participação foi idêntica antes e depois. A validação comprova o HTML e a imagem publicados; não afirma envio ou renderização observada numa conversa do WhatsApp. A exibição e os caches do cliente externo continuam sob o controle do WhatsApp.

Evidência em `.local/link-preview-validation.json`, arte de produção em `.local/convite-preview-zilvone-producao.png` e contrato em [PREVIAS_DE_LINKS.md](PREVIAS_DE_LINKS.md).

## Idiomas públicos — 15/12/2026

Corrigida a seleção que antes traduzia principalmente a leitura das matérias, deixando boa parte da interface em português. As páginas públicas, capa ilustrativa, cabeçalho, menu mobile, rodapé, carregamento, vazios, erros e página não encontrada agora usam PT/EN/FR. A preferência do navegador é aplicada à primeira visita, com inglês sem correspondência. A escolha manual é compartilhada com os controles de leitura e preservada neste navegador; links e PDFs mantêm o idioma.

Passaram tipos, formatação, build, 20 testes Node e os cinco percursos de navegador. A verificação nova usa contextos PT-BR, EN-GB, FR-CA e ES-ES, incluindo fallback inglês, prioridade do endereço explícito, persistência manual, recarga, pesquisa e âncora. Foram percorridos catálogo, edição, assuntos, perfil indisponível, matéria sem endereço, privacidade e página não encontrada. Os títulos das páginas e das matérias acompanham o idioma e existe somente um elemento de título no cabeçalho do documento.

As verificações de 320, 390, 768 e 1440 px passaram nos idiomas testados. Foi inspecionada a captura francesa em 390 px, preservando a sequência de abertura aprovada. A análise axe selecionada passou. A jornada de publicação confirmou novamente página/PDF em francês e inglês, leitura sem JavaScript e manutenção do idioma francês no convite após uma escolha pública por inglês. O ajuste final de metadados foi seguido de nova execução dos dois percursos afetados, ambos aprovados.

Publicação `b138098` conferida no domínio principal: conteúdo e título francês, navegação ao catálogo mantendo francês e fallback inglês para idioma sem correspondência. Os 20 testes da origem passaram antes da troca. A conferência de produção utilizou apenas páginas públicas, sem ações sobre participações. Evidência em `.local/public-i18n-validation.json` e especificação em [IDIOMAS.md](IDIOMAS.md).

## Retorno ao topo nas transições — 14/12/2026

Cada nova etapa do convite e cada mudança de contribuição agora começa no topo, com foco no título. O controle foi centralizado no convite, substituindo o ajuste que existia apenas na apresentação. A atualização ocorre antes da pintura e independe da revisão do cadastro, evitando deslocar a leitura em atualizações da mesma etapa.

Passaram tipos, formatação, build e os dois percursos Playwright de prévia e jornada completa. Em 390 px, foram conferidos topo, título visível e foco após abertura, apresentação, proposta, troca para €97 e aceite. O interesse em capa manteve a rolagem. No ensaio local, a tela de espera foi rolada até o fim; a confirmação fictícia de recebimento foi detectada pela consulta automática e a nova tela voltou ao topo sem recarga.

Os 19 testes Node passaram na VPS antes de publicar `d58f736`. A prévia no navegador integrado em `ozqara.com` confirmou rolagem zero nas transições para carta, apresentação e proposta. A comparação integral da projeção real antes e depois foi idêntica. Nenhuma decisão, pagamento ou métrica de destinatário foi alterada pela conferência.

## Continuidade do convite — 14/12/2026

Removido o botão repetido **Conhecer a revista** da proposta e da espera por pagamento. A apresentação continua após a carta, em PT/EN/FR. A lógica de releitura e seu botão de retorno foram retirados; a verificação axe da apresentação foi mantida antes da continuidade à proposta no teste existente.

Passaram tipos, formatação dos arquivos alterados, build e os dois percursos Playwright de prévia isolada e jornada editorial completa. Na VPS, os 18 testes Node passaram antes da publicação de `469d90a`. O navegador integrado confirmou a proposta sem o botão repetido usando `preview=1`. A projeção real antes e depois foi idêntica: nenhuma abertura, decisão, pagamento ou métrica foi alterada pela conferência. Registros anteriores de releitura neste documento descrevem o comportamento das versões anteriores.

Atualizado em 13/12/2026 · fluxo local existente aprovado expressamente por Leonardo. Ajustes de convites em lote e perfil do participante implementados para validação local. Conteúdo e participações dos ensaios são fictícios.

## Verificações executadas

A formatação também passou em `pnpm format:check`. A execução final do navegador conferiu a leitura da matéria em francês e o link para seu PDF com JavaScript desativado, sem erros na navegação normal.

| Verificação                                        | Resultado                                                                                                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| TypeScript estrito (`pnpm check`)                  | Passou                                                                                                    |
| Build exportado (`pnpm build`)                     | Passou; interfaces estáticas geradas                                                                      |
| Domínio e integração HTTP/SQLite/PDF (`pnpm test`) | 10 testes passaram, com múltiplas verificações do percurso completo, lotes e telefones                    |
| Vila (`python ... test_intake.py`)                 | 13 testes passaram                                                                                        |
| Fotografia e bridge (`python ... test_photo.py`)   | 1 teste passou                                                                                            |
| Navegador (`pnpm test:e2e`)                        | 3 testes passaram em Edge headless                                                                        |
| Acessibilidade automatizada nas telas verificadas  | Sem violações detectadas nas regras WCAG A/AA selecionadas para Início, matéria e resultado do lote       |
| Layout                                             | Sem rolagem horizontal em 320, 390, 768 e 1440 px no Início; revisão visual de capturas do site e console |

O teste de navegador percorreu criação de convite → envelope em francês → €147 → recusa → €97 → aceite → confirmação manual fictícia → URL de espera → caso isolado da Vila → F02 → texto em francês → aprovação pela tela do participante → PT/EN revisados → publicação → página/PDF no idioma selecionado. Uma sessão com navegador espanhol recebeu inglês. A publicação manteve o endereço anterior de espera.

A nova verificação de navegador percorreu prévia de CSV com dois idiomas → geração → links diferentes para os nomes corretos → download CSV → recarga e recuperação pelo histórico → abertura do convite francês com o nome da pessoa → aviso e bloqueio de nomes repetidos. O console não possui os antigos campos de área/assuntos no cadastro do convite. Na redação, a área recebida da coleta francesa aparece como resposta do participante. Foram inspecionadas capturas dos lotes em desktop e celular; não houve rolagem horizontal da página a 390 px.

Os testes novos de domínio conferiram lista simples, tabela do Excel, CSV com aspas e quebras de linha, nomes com vírgula/aspas/acentos, limite do lote, idioma inválido, colunas extras, duplicados confirmados, transação revertida após falha simulada, repetição do pedido sem duplicação, recuperação após reabrir o banco, tokens cifrados e ausentes dos eventos, chave ausente sem regeneração, sinalização de link substituído, sessão/CSRF e proteção do CSV contra fórmulas. O perfil é recebido do F02, bloqueia a redação enquanto pendente e invalida aprovação/traduções quando muda; reimportar as mesmas respostas preserva aprovação.

Na Vila, os novos testes conferiram a sequência identidade → área → assuntos → contexto, o bloqueio de relato antecipado por comando, as perguntas em francês, limites dos campos e compatibilidade com coletas antigas sem marcador de perfil. Os conjuntos de chaves de PT/EN/FR continuam iguais. O reaproveitamento de perfis de edições anteriores foi registrado como backlog, sem associação automática por nome.

Ajuste da lista de contatos em 13/12/2026: novo CSV UTF-8 com BOM, delimitador `;` e somente `nome`/`telefone`. A releitura do arquivo salvo conferiu os 308 pares, números distintos e integridade do original. O parser e o schema reais do site aceitaram as 308 linhas. Foram preservados nomes iguais com telefones diferentes, sujeitos à conferência de homônimos já existente. Os dados pessoais ficaram fora do Git. O novo teste de domínio criou 308 pessoas fictícias em banco temporário, conferiu a associação telefone/link, a exportação e a ausência dos números nas projeções públicas. O teste de navegador passou a importar um arquivo CSV sintético e conferir seu telefone na prévia e sua ausência no convite público. O limite passou a 1000, com rejeição de 1001 linhas; o limite de corpo maior vale apenas para lotes autenticados. Python/Vila não foi alterado nesta rodada.

O teste de integração verificou também: acesso sem sessão negado; abertura de prévia sem alterar oferta; revisão concorrente antiga rejeitada; cartão antes do pagamento negado; publicação incompleta bloqueada; revisão de fonte invalidando traduções; metadados dos PDFs nos três idiomas; montagem da edição; arquivo e recuperação com hashes; registro de encerramento sem perder a URL pública; substituição de link revogando o anterior. O sumário é conferido com conjunto grande o bastante para exigir mais de uma página.

Fotografia: teste com imagem sintética, scanner substituído apenas na unidade de teste, autorização atual, derivada JPEG sem EXIF e inclusão em PDF. Isso não afirma que um arquivo real foi examinado pelo antivírus nesta rodada. O código de operação mantém o bloqueio se o scanner não estiver disponível.

## Correções encontradas durante a validação

Foi corrigido o contraste do número da edição, apontado pelo axe. Também foram conferidos o registro tipado do histórico, a atribuição do idioma na página e a conservação da URL após encerramento. Na rodada de lotes, uma asserção inicial procurava o nome no título editorial do convite; a verificação foi corrigida para conferir o nome no envelope, onde ele é exibido. Falhas iniciais foram resolvidas; o relatório se refere às execuções concluídas com sucesso.

## Limites do ensaio

### Apresentação da revista — 13/12/2026

Adicionada uma etapa entre a carta e a proposta com propósito, edição e acesso posterior às histórias em PT/EN/FR. Os 12 testes Node passaram, incluindo a persistência de `introduced` e a compatibilidade das APIs de hospedagem. O navegador percorreu a apresentação em francês, sua recarga sem exibir preço e a continuidade à proposta de €147; a etapa também pode ser relida a partir da oferta ou enquanto aguarda pagamento. Build, tipos e formatação passaram.

A atualização foi publicada em `/opt/ozqara-site/releases/intro-078f6b7`, após o push dos commits para `main`, usando o mesmo acesso administrativo do deploy anterior. Os 12 testes passaram também na VPS, usando o Python do ambiente virtual do serviço. Antes da ativação, foi criada uma cópia privada do estado e da chave dos lotes em `/var/backups/ozqara-site/intro-078f6b7-20261213T191214Z`. O serviço está ativo, a saúde pública respondeu 200 e o bootstrap do console permaneceu bloqueado na porta pública (404). Nenhuma configuração de DNS, permissão do servidor ou outro serviço foi alterado.

No navegador integrado, o convite real em `https://ozqara.com` percorreu envelope → carta personalizada → apresentação da revista sem valores → recarga na mesma etapa → proposta de €147 sem mostrar as condições seguintes. Após o teste, por solicitação explícita do usuário, o mesmo link voltou ao envelope fechado e ao valor inicial. Nome, telefone, carta, token e histórico foram preservados, sem confirmação de pagamento. Os dados e a URL privada de teste permanecem somente no registro local ignorado pelo Git.

Sem cobrança ou transferência real, mensagem externa, grupo real, validação de participante real, chamada de modelo/tradutor ou implantação na VPS. O texto e as traduções demonstrativas foram fornecidos como material fictício. Grupo, termos definitivos, retenção e canais reais dependem da operação aprovada.

As verificações de navegador foram automatizadas no Edge e complementadas por inspeção de capturas. Não houve teste manual em iPhone/Android físicos, auditoria completa com leitor de tela ou ensaio de produção. O console e a integração são locais e isolados. A cópia independente antes de excluir um grupo exige a conferência do responsável; o teste de recuperação local não substitui essa cópia.

## Evidências e aceite

Projeto Mastermind `ozqara-site`, método `120x-plus@0.1.0`, escopo `site-local`. Artefato inicial `site-local-delivery`: aceite explícito do fluxo local registrado em 13/12/2026 na solicitação `site-local-delivery-approval-1797137314771`. Sessão dos novos ajustes: `ozqara-batch-profile-20261213`. O fluxo completo do método não foi declarado aprovado.

Evidências de navegador em `test-results/` (ignoradas no Git), dados fictícios da versão visível em `private/`, bancos separados dos ensaios automatizados em temporários/`.local/`, rastreio de execução e checkpoint em `.mastermind/`/`.mastermind-work/`. Nenhuma aprovação das novas telas, publicação externa, cobrança ou envio real foi presumida.

## Ajustes publicados de apresentação — 13/12/2026

O significado adotado pela marca abre a apresentação após a carta: OZ — força; QARA — chamar, erguer a voz; Força que encontra voz. O percurso de navegador em francês passou novamente, incluindo foco e título dentro da área visível ao entrar e reler a apresentação, recarga persistente, ausência de preços nessa tela e continuidade do fluxo. A análise axe selecionada passou. Tipos, build, formatação e integridade do diff passaram.

No catálogo vazio, a mensagem passou a ser “Novas histórias estão a caminho. O catálogo será aberto com o lançamento da primeira edição.” O Conecte-se informa também que a primeira edição aguarda revisão. Ambos os textos foram observados no domínio publicado.

A capa da página inicial agora precede “Há força em toda voz…” até 720 px. O teste existente das páginas públicas passou: navegação por teclado, acessibilidade e ausência de rolagem horizontal em 320, 390, 768 e 1440 px. As capturas locais foram inspecionadas em 390 e 1440 px; a primeira mostra a capa acima do texto e a segunda mantém as duas colunas. Essa verificação mobile usa navegador automatizado, sem alegar ensaio em aparelho físico.

A origem publicada é `intro-59808a4`; os 12 testes Node passaram na VPS. O navegador no domínio principal confirmou a explicação PT após a carta personalizada e a releitura começando pelo título. Ao final, o mesmo convite de teste foi reiniciado no envelope fechado, preservando endereço, nome e personalização. Não houve aceite de participação, confirmação de pagamento ou envio de WhatsApp pelo agente nesta rodada.

### Refinamento da ordem mobile — 13/12/2026

Conforme as referências do usuário, a abertura até 720 px agora apresenta identificação da revista → capa → faixa OZ/QARA → “Há força…” com texto e ações. Foram usados os mesmos elementos, sem duplicação de conteúdo. Capturas em 390 e 1440 px foram inspecionadas: ordem mobile correta e composição desktop preservada. Tipos, build, formatação, diff e o teste existente de páginas públicas passaram, incluindo teclado, axe e ausência de rolagem horizontal em 320, 390, 768 e 1440 px.

Publicado o código `176614a`. Conferência HTTP no domínio principal confirmou a marcação nova e os dois arquivos CSS idênticos ao build local. Na VPS, os 12 testes Node passaram e o serviço está ativo. Evidência em `.local/mobile-opening-validation.json`, sem alteração no convite de teste. A validação mobile usa navegador automatizado; não afirma ensaio em aparelho físico.

Próxima ação: Leonardo abrir `/operacao/` → **Convites em lote**, conferir a geração e a recuperação dos links e revisar o perfil recebido da Vila antes da redação. [Contrato e backlog de participações anteriores](CONVITES_E_PERFIL.md).
