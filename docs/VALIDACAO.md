# Validação local — OZQARA

23/11/2026 · versão de implementação para revisão de Leonardo. Conteúdo e participações dos ensaios são fictícios.

## Verificações executadas

A formatação também passou em `pnpm format:check`. A execução final do navegador conferiu a leitura da matéria em francês e o link para seu PDF com JavaScript desativado, sem erros na navegação normal.

| Verificação                                        | Resultado                                                                                                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| TypeScript estrito (`pnpm check`)                  | Passou                                                                                                    |
| Build exportado (`pnpm build`)                     | Passou; interfaces estáticas geradas                                                                      |
| Domínio e integração HTTP/SQLite/PDF (`pnpm test`) | 4 testes passaram, com múltiplas verificações do percurso completo                                        |
| Vila (`python ... test_intake.py`)                 | 11 testes passaram                                                                                        |
| Fotografia e bridge (`python ... test_photo.py`)   | 1 teste passou                                                                                            |
| Navegador (`pnpm test:e2e`)                        | 2 testes passaram em Edge headless                                                                        |
| Acessibilidade automatizada nas telas verificadas  | Sem violações detectadas nas regras WCAG A/AA selecionadas para Início e matéria                          |
| Layout                                             | Sem rolagem horizontal em 320, 390, 768 e 1440 px no Início; revisão visual de capturas do site e console |

O teste de navegador percorreu criação de convite → envelope em francês → €147 → recusa → €97 → aceite → confirmação manual fictícia → URL de espera → caso isolado da Vila → F02 → texto em francês → aprovação pela tela do participante → PT/EN revisados → publicação → página/PDF no idioma selecionado. Uma sessão com navegador espanhol recebeu inglês. A publicação manteve o endereço anterior de espera.

O teste de integração verificou também: acesso sem sessão negado; abertura de prévia sem alterar oferta; revisão concorrente antiga rejeitada; cartão antes do pagamento negado; publicação incompleta bloqueada; revisão de fonte invalidando traduções; metadados dos PDFs nos três idiomas; montagem da edição; arquivo e recuperação com hashes; registro de encerramento sem perder a URL pública; substituição de link revogando o anterior. O sumário é conferido com conjunto grande o bastante para exigir mais de uma página.

Fotografia: teste com imagem sintética, scanner substituído apenas na unidade de teste, autorização atual, derivada JPEG sem EXIF e inclusão em PDF. Isso não afirma que um arquivo real foi examinado pelo antivírus nesta rodada. O código de operação mantém o bloqueio se o scanner não estiver disponível.

## Correções encontradas durante a validação

Foi corrigido o contraste do número da edição, apontado pelo axe. Também foram conferidos o registro tipado do histórico, a atribuição do idioma na página e a conservação da URL após encerramento. Falhas iniciais de tipo/build foram resolvidas; o relatório se refere às execuções concluídas com sucesso.

## Limites do ensaio

Sem cobrança ou transferência real, mensagem externa, grupo real, validação de participante real, chamada de modelo/tradutor ou implantação na VPS. O texto e as traduções demonstrativas foram fornecidos como material fictício. Grupo, termos definitivos, retenção e canais reais dependem da operação aprovada.

As verificações de navegador foram automatizadas no Edge e complementadas por inspeção de capturas. Não houve teste manual em iPhone/Android físicos, auditoria completa com leitor de tela ou ensaio de produção. O console e a integração são locais e isolados. A cópia independente antes de excluir um grupo exige a conferência do responsável; o teste de recuperação local não substitui essa cópia.

## Evidências e aceite

Projeto Mastermind `ozqara-site`, método `120x-plus@0.1.0`, escopo `site-local`. Artefato de entrega `site-local-delivery`, submetido para revisão humana; sessão de fechamento `ozqara-site-local-review`. A validação nativa do runtime e a cadeia de auditoria passaram. O fluxo completo do método não foi declarado aprovado.

Evidências de navegador em `test-results/` (ignoradas no Git), dados fictícios em `private/`, rastreio de execução e checkpoint em `.mastermind/`/`.mastermind-work/`. O relatório de entrega é registrado como artefato Mastermind proposto para revisão; nenhuma aprovação de Leonardo foi presumida.

Próxima ação: Leonardo abrir `/validacao/`, conferir o comportamento e a direção visual e indicar o aceite ou os ajustes desta versão local.
