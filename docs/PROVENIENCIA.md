# Proveniência e decisões de implementação

Data: 23/11/2026. Projeto: OZQARA (`revista-nova`), primeira edição digital (`revista-nova-e01`).

## Fontes

Requisitos consolidados do projeto editorial em `C:/Users/Leonardo/Documents/ChatGPT/OZQARA/site/planejamento/`; cópias de referência em `docs/requisitos`. Direção visual v002 e desenho público d003 aprovados no repositório `C:/Users/Leonardo/Desktop/Work/Baxhen/clientes/revista`. Convite: decisões i002–i005 prevalecem sobre telas históricas de coleta/ZIP.

Fontes Source Serif 4 e Source Sans 3 copiadas do pacote visual v001 travado. Licenças preservadas em `public/fonts`. A linguagem editorial usa marfim #F7F4EE, vinho #6F263D, carvão #232321 e dourado #B49A62. O lettering e a capa final não foram declarados aprovados; a capa tipográfica do site é um estudo de apresentação.

Código da Vila copiado do projeto OZQARA em `village/`, sem dados, token, arquivos, bancos, chaves, configuração privada ou proprietário de implantação. Os adaptadores locais usam uma nova raiz de estado. Alterações da cópia: cabeçalho de autorização no idioma correto; exportação das caixas de entrada/saída do caso para preservar interações capturadas; em 13/12/2026, perguntas e validações de área/assuntos antes dos detalhes da matéria, com compatibilidade para coletas anteriores. O código original e a VPS ficaram intactos.

## Escolhas concretizadas

- Next.js com exportação estática, TypeScript estrito, pnpm e fontes locais. Um serviço Node/SQLite separado controla estados e serve as variantes e os artefatos públicos. Essa separação resolve a necessidade de criar o endereço de espera depois do pagamento sem reconstruir todas as interfaces.
- Endereço neutro da matéria: `/edicoes/edicao-01/<id>/`; o ID não muda entre espera e lançamento. Seleção de idioma por preferência do navegador ou escolha explícita. O PDF possui idioma fixo e seu link acompanha a página.
- A revisão pública continua sendo resumo + PDF. Não há republicação integral da matéria em HTML. A revisão privada exibe o texto completo e a fotografia selecionada para aprovação.
- PDFs individuais e PDF completo da edição estão disponíveis por idioma. Cada montagem calcula seu próprio sumário e paginação. A aprovação é da versão-fonte; traduções precisam de revisão editorial registrada.
- Aprovação do participante por link privado imprevisível, associado à versão da matéria. Trocar a versão ou o link revoga o acesso anterior. Isso não equivale a autenticação de uma equipe multiusuária ou a uma assinatura qualificada.
- O número real de WhatsApp fica em configuração. Sem ele, o ensaio oferece cópia da mensagem, sem inventar um contato. Grupos são criados pela equipe; a aplicação registra o convite privado, não inventa um grupo nem o exclui automaticamente.
- A Vila de validação não carrega transporte externo. O código de captura/validação pode ser exercitado localmente e o F02 alimenta o site. Integrar o transporte real continua uma configuração operacional após o aceite local.

## Referências técnicas consultadas

- [Next.js — exportação estática](https://nextjs.org/docs/app/guides/static-exports): geração das interfaces e limites de recursos que dependem de servidor.
- [Node.js — SQLite](https://nodejs.org/api/sqlite.html): persistência local com `DatabaseSync`.
- [MDN — Navigator.languages](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/languages): preferências ordenadas do navegador e variantes regionais.

As versões exatas instaladas constam de `pnpm-lock.yaml`. O ambiente utilizado tem Node 24.16.0, Python 3.13.14 e pnpm 10.13.1. Os resultados efetivamente executados estão em [VALIDACAO.md](VALIDACAO.md).
