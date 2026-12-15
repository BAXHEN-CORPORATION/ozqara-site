# Idiomas do site público

O site público oferece português, inglês e francês. Na primeira visita, utiliza a lista de idiomas preferidos do navegador, na ordem informada. Variações regionais como `pt-BR`, `pt-PT` e `fr-CA` usam a versão correspondente. Sem idioma compatível, apresenta inglês.

A seleção segue esta ordem: parâmetro explícito `lang` do endereço; escolha manual anteriormente guardada neste navegador; preferências do navegador; inglês. Um parâmetro explícito sem correspondência também usa inglês. O seletor PT/EN/FR do cabeçalho e os controles de leitura compartilham a mesma preferência. A escolha manual é guardada em `localStorage`, na chave `ozqara-language`; se o armazenamento estiver indisponível, a seleção da página e os links continuam funcionando.

Os links públicos levam o idioma consigo e preservam pesquisa e âncora. A página inicial, a capa ilustrativa, o catálogo, a edição, os perfis, os assuntos, a privacidade, os avisos, o carregamento, a página não encontrada, os menus e o rodapé usam textos PT/EN/FR. Matérias e links de PDF seguem o idioma de leitura. Nomes, áreas e assuntos recebidos dos participantes mantêm seu conteúdo editorial; não é realizada tradução automática desses dados.

O atendimento, a carta e a aprovação mantêm o idioma preferido registrado para cada participante. A preferência pública de leitura não altera esse cadastro. O console interno permanece em português.

O HTML estático de base usa inglês. Com JavaScript, o site detecta a preferência no navegador e atualiza conteúdo, idioma do documento e metadados. A leitura de matérias sem JavaScript continua atendida pelo servidor, com seleção por `lang` ou `Accept-Language` e link de PDF no idioma correspondente. Os links dessa leitura também preservam o idioma.

Implementação: `src/components/SiteLanguage.tsx` coordena a preferência; `src/lib/site-language.ts` resolve a seleção e os links; `src/lib/public-copy.ts` contém as traduções públicas. `Shell` aceita um idioma explícito para os fluxos do participante.

Verificação: preferências PT/EN/FR, variações regionais, espanhol com fallback inglês, parâmetro explícito, escolha manual, persistência após recarga, pesquisa e âncora preservadas, navegação entre páginas e perfis indisponíveis. O navegador também confere ausência de rolagem horizontal em 320, 390, 768 e 1440 px, acessibilidade nas regras selecionadas, leitura/PDF em francês e inglês e preservação do idioma do convite após mudar o idioma público.
