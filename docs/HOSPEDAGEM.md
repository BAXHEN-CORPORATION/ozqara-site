# Hospedagem: Netlify e origem na VPS

## Tessa Valcour — 17/12/2026

Publicada a primeira proposta de `/tessa-valcour/` em PT/EN/FR, com retrato realista, apresentação da marca, personalidade, identificação virtual e contato humano. O rodapé oferece acesso e os metadados de compartilhamento incluem imagem própria. [Referências e guia de uso](TESSA_VALCOUR.md).

A origem usa `/opt/ozqara-site/releases/tessa-ab7038f`, correspondente ao commit `ab7038f`. As dependências existentes foram reutilizadas por symlink; o pacote de código e build tem aproximadamente 3 MB. Backup consistente em `/var/backups/ozqara-site/tessa-ab7038f-20261217T072630Z`. O estado dos participantes foi preservado.

Passaram tipos, formatação dos arquivos alterados, build, 22 testes Node no Windows e na VPS, os dois percursos Playwright da Tessa e os dois percursos públicos existentes de idiomas e celular. A conferência em produção confirmou HTTP 200 nos três idiomas, metadados localizados, hashes e MIME das duas imagens, serviço ativo e HTTP 404 nas rotas privadas. O navegador integrado confirmou a apresentação portuguesa com retrato e sem erros no console. Evidência privada em `.local/tessa-production-validation.json`. DNS e configuração da Netlify permanecem os existentes.

## Prévias personalizadas de links — 16/12/2026

Origem atualizada para `/opt/ozqara-site/releases/intro-e4a6a56`, com o código enviado à `main`. O HTML inicial inclui Open Graph e cartões de compartilhamento; convites comuns e links atribuídos às mensagens têm nome e imagem do envelope, no idioma do participante. Os demais links públicos recebem apresentação da revista. [Detalhes e limites das prévias](PREVIAS_DE_LINKS.md).

A imagem PNG é gerada localmente pelo Pillow já instalado e pelas fontes da marca, com cache privado persistente. O endpoint público valida identificadores opacos e não expõe o token que abre o convite. Os agentes de prévia do WhatsApp e Facebook podem buscar HTML e imagem; console, APIs editoriais e indexação dos convites continuam protegidos.

Passaram tipos, formatação, build, 22 testes Node e os dois percursos Playwright afetados. Os 22 testes também passaram na VPS antes da troca. A conferência em `ozqara.com`, usando o agente HTTP do WhatsApp, retornou metadados personalizados e uma imagem PNG de 1200 × 630 e 73.762 bytes; a imagem real foi inspecionada. A projeção da participação antes e depois foi idêntica. Não foi enviada mensagem pelo agente nem declarada confirmação visual dentro do cliente WhatsApp.

Backup consistente em `/var/backups/ozqara-site/intro-e4a6a56-20261216T091050Z`; versão anterior preservada. O pacote utilizou fontes de `HEAD` e o build validado, preservando alterações locais pendentes em documentos. Evidência privada em `.local/link-preview-validation.json`.

## Confirmação do contato e curiosidade — 15/12/2026

Origem atualizada para `/opt/ozqara-site/releases/curiosity-257f17b`, com o código enviado à `main`. A V13 é uma continuação manual com fato específico, curiosidade e convite, sem repetir saudação ou apresentação de Tessa. A confirmação inicial é controlada separadamente e não entra na taxa de clique do convite. As mensagens V11/V12 já enviadas permanecem preservadas.

Passaram tipos, formatação dos arquivos alterados, build, 21 testes Node no Windows e na VPS e o percurso Playwright da V13. A publicação verificou espaço e compartilhou as dependências existentes. Backup consistente em `/var/backups/ozqara-site/curiosity-257f17b-20261215T202346Z`. Os dez rascunhos agendados foram atualizados para V13 sem alterar links, cartas, estados ou outros contatos; cópia anterior em `/var/backups/ozqara-site/curiosity-ten-20261215T202431Z`. A primeira etapa das 07:00 usa confirmações sem link e só permite a continuação após resposta explícita.

## Internacionalização pública — 15/12/2026

Origem atualizada para `/opt/ozqara-site/releases/intro-b138098`. Os commits `58f99fb` e `b138098` foram enviados à `main`. Página inicial, catálogo, edição, perfis, assuntos, privacidade, avisos e navegação têm versões PT/EN/FR, selecionadas pela preferência do navegador com fallback inglês. A seleção manual fica guardada e os links preservam idioma, pesquisa e âncora. [Contrato dos idiomas](IDIOMAS.md).

O título e a descrição são renderizados pelo mesmo componente da página, evitando disputa com metadados estáticos. Os testes verificam um único título por página e a correspondência com o idioma e a matéria. O fluxo do participante mantém seu idioma cadastrado.

Passaram tipos, formatação, build, 20 testes Node e os cinco percursos Playwright. Após o ajuste de metadados, os percursos de idiomas e de publicação foram executados novamente com sucesso. Os 20 testes também passaram na VPS antes da troca. O navegador integrado confirmou a página e o título em francês, a navegação ao catálogo francês e a apresentação em inglês para idioma sem correspondência. Backup consistente em `/var/backups/ozqara-site/intro-b138098-20261215T193353Z`; versão anterior preservada e dependências reutilizadas por symlink. Não foram alterados convites, pagamentos ou métricas de participantes.

O endereço público é `https://ozqara.com`; o endereço provisório é `https://ozqara.netlify.app`. A Netlify encaminha os pedidos para `https://api.ozqara.com`. A origem na VPS executa Node.js, SQLite e o bridge Python. HTML e bundles vêm da mesma versão para preservar CSP, os PDFs e a leitura sem JavaScript.

## Netlify

Repositório: `BAXHEN-CORPORATION/ozqara-site`, branch `main`. O arquivo `netlify.toml` define build `pnpm build`, diretório `out`, Node 24, desativação do adaptador Next e as regras de proxy. Não precisa cadastrar credenciais, caminhos de banco ou Python na Netlify. A versão do pnpm já está fixada no `package.json`.

O site público bloqueia `/operacao/`, `/validacao/` e `/api/operator/`. O servidor da origem também bloqueia essas rotas, mesmo se alguém o acessar diretamente. O console é servido somente em loopback na porta 3101 e acessado por túnel SSH. Não há login público de equipe nesta entrega.

No computador autorizado, mantenha este túnel aberto e acesse `http://127.0.0.1:3101/operacao/`:

```powershell
ssh -N -i "$env:USERPROFILE\.ssh\vozes-livres-vps_ed25519" -o StrictHostKeyChecking=yes -L 127.0.0.1:3101:127.0.0.1:3101 vozeslivres@178.105.248.211
```

## DNS externo na Cloudflare

| Tipo  | Nome  | Destino              |
| ----- | ----- | -------------------- |
| CNAME | `@`   | `ozqara.netlify.app` |
| CNAME | `www` | `ozqara.netlify.app` |
| A     | `api` | `178.105.248.211`    |

Os nomes `ozqara.com` e `www.ozqara.com` precisam estar associados ao projeto na Netlify. Remova os registros de estacionamento conflitantes. A delegação dos nameservers deve estar ativa na Cloudflare. Configure inicialmente os registros como **DNS only** para emitir e verificar os certificados dos dois serviços. Não altere registros de email.

## Backend

Configuração em `/etc/ozqara-site/site.env`, conforme [exemplo](../deploy/site.env.example). Ela é carregada pelo systemd e fica fora do repositório. O `OZQARA_PUBLIC_ORIGIN` define os links de convite, revisão e cartões PDF; `OZQARA_ALLOWED_ORIGINS` permite usar o endereço com `www` e o endereço provisório. Nenhum cabeçalho enviado pelo visitante escolhe o domínio dos links.

Código em `/opt/ozqara-site/releases/`, versão ativa pelo symlink `current`. Serviço `ozqara-site.service`, executado como usuário dedicado `ozqara-site`, sem root e com escrita limitada a `/var/lib/ozqara-site`. Banco, chave dos lotes e arquivos ficam nessa pasta persistente e privada, independente da versão do código.

O primeiro banco de produção começa vazio e em modo `live`. A aplicação recusa converter um banco demonstrativo com pessoas cadastradas em banco real. Os dados fictícios da versão Windows não são enviados. A configuração `OZQARA_START_VILA=0` desliga o console auxiliar; não cria outro consumidor do Telegram nem altera o piloto editorial existente.

Atualizações precisam publicar o código da origem e seu `out/` na VPS, validar o serviço e depois atualizar `main` para a Netlify. Um build bem-sucedido na Netlify não atualiza sozinho o processo na VPS. Para reverter, retorne `current` à versão anterior e reinicie somente `ozqara-site.service`; preserve `/var/lib/ozqara-site`.

Antes de atualizações e periodicamente, faça backup consistente do SQLite e dos arquivos, incluindo `batch-key.bin`. A cópia independente e a retenção dos materiais editoriais continuam sob a operação da equipe. O modo público não ativa transporte Telegram, tradução automática ou verificação bancária.

## Verificação da origem em 13/12/2026

Origem instalada com código `2e5a8f2`, estado de produção novo e vazio, serviço habilitado no boot e portas 3100/3101 somente em loopback. Na VPS passaram os 12 testes Node, 13 da Vila e 1 de fotografia. No Windows passaram também o build, formatação, tipos e os três testes de navegador. As verificações HTTP confirmaram a API pública em modo real, o bloqueio de bootstrap editorial na porta pública e sua disponibilidade apenas no console privado. A emissão do certificado de `api.ozqara.com` foi concluída pelo Caddy.

O Caddy existente tem `admin off`; `systemctl reload caddy` não funciona nessa configuração. Valide o arquivo completo antes de reiniciar o serviço. A configuração anterior ao site foi preservada em `/etc/caddy/Caddyfile.before-ozqara-20261213`.

## Publicação verificada em 13/12/2026

A Netlify publicou `main` em `9269d22`; a origem executa o código `2e5a8f2` com a configuração de produção externa ao Git. O painel confirmou HTTPS por Let's Encrypt para `ozqara.com` e `www.ozqara.com`, com renovação automática. Os registros `@`, `www` e `api` foram salvos como **Somente DNS** na Cloudflare; os registros de email foram preservados.

As verificações do domínio na infraestrutura publicada, com certificado válido, retornaram: página inicial 200 com o conteúdo OZQARA; `/api/health`, `/api/config` e `/api/catalog` 200; `/api/operator/bootstrap` e `/operacao/` 404. Um POST de revisão inexistente com origem `https://www.ozqara.com` foi aceito pela proteção de origem e recusado pelo domínio sem alterar dados. O catálogo de produção está vazio, sem conteúdo fictício. A API também respondeu pelo endereço `ozqara.netlify.app`.

Na primeira verificação, o resolvedor desta rede ainda devolvia o estacionamento antigo da Namecheap. A configuração autoritativa já devolvia os destinos novos. Caches anteriores podem continuar mostrando o endereço antigo durante a propagação; isso não exige outro deploy nem mudança dos registros novos.

## Correção de encaminhamento e diagnóstico da rede em 13/12/2026

A Netlify estava com `www.ozqara.com` como principal. Foi definido `ozqara.com` como principal; a origem passou a responder 200 diretamente, e `www` passou a redirecionar para ela, ambos com certificado válido.

O roteador desta rede (`192.168.1.1`) ainda respondia `162.255.119.186` para o domínio e os IPs de estacionamento para `www`. A consulta ao resolvedor público `1.1.1.1` e aos dois servidores autoritativos da Cloudflare confirmou os registros novos. Esse problema local é independente do serviço na VPS e do deploy da Netlify. Limpar apenas o cache do Windows não esvaziou o cache do roteador.

Se for necessário acessar imediatamente nesta rede, uma alternativa é configurar temporariamente o DNS da interface Wi-Fi do computador como `1.1.1.1` e `1.0.0.1`, limpar o cache e reabrir o navegador. Essa alteração exige administrador e não foi executada pelo agente.

## Atualização da apresentação no convite — 13/12/2026

Versão ativa da origem: `/opt/ozqara-site/releases/intro-078f6b7`, com a apresentação da revista antes da proposta. Os commits `ed0fdd7` e `078f6b7` foram enviados para `main`. O serviço foi reiniciado somente após os 12 testes passarem; o estado persistente foi copiado antes da troca para `/var/backups/ozqara-site/intro-078f6b7-20261213T191214Z`. A versão anterior `2e5a8f2` foi preservada para reversão.

O deploy anterior e esta atualização usam **`root@178.105.248.211` com a chave existente `vozes-livres-vps_ed25519`**. O usuário `vozeslivres` continua sendo o acesso de operação/túnel e não possui autorização sudo para implantar a OZQARA; isso não significa ausência do acesso administrativo já configurado. Não foi ampliada nenhuma permissão.

Nos testes da VPS, use o Python já configurado em `OZQARA_PYTHON=/opt/ozqara-site/venv/bin/python` e inclua `/opt/ozqara-site/venv/bin` no `PATH`. O comando `python` não existe no caminho global; o ambiente virtual contém Pillow e as dependências do bridge. A primeira checagem, sem esse ambiente, falhou antes de parar o serviço e foi preservada em `intro-078f6b7-preflight-missing-python`; a execução com o ambiente correto passou integralmente.

O teste no domínio principal confirmou carta personalizada, apresentação persistente sem preços e proposta inicial de €147. O convite de teste foi reiniciado ao envelope por solicitação do usuário, preservando o endereço e o texto. O acesso público ao console continua bloqueado.

## Significado do nome, catálogo e capa no mobile — 13/12/2026

Versão ativa da origem: `/opt/ozqara-site/releases/intro-59808a4`. Os commits `7fa480a`, `9bac5ef`, `94f63fd` e `59808a4` foram enviados para `main`: explicação do nome depois da carta, textos positivos sobre a primeira edição, início da apresentação com foco no título e capa antes do texto principal até 720 px.

O deploy final passou nos 12 testes Node antes da troca. O backup consistente do estado e da chave está em `/var/backups/ozqara-site/intro-59808a4-20261213T194946Z`; a versão anterior `intro-94f63fd` foi preservada. O serviço está ativo. A conferência em `ozqara.com` mostrou os textos novos do catálogo e o significado do nome no convite. Após os testes, o mesmo convite retornou ao envelope fechado com a proposta inicial de €147, personalização preservada e sem confirmação de pagamento.

## Ordem final da abertura mobile — 13/12/2026

Origem atualizada para `/opt/ozqara-site/releases/intro-176614a`, com `main` contendo o mesmo código. Até 720 px, a abertura segue: identificação “REVISTA DIGITAL · HISTÓRIAS E CONEXÕES” → capa → faixa OZ/QARA → título “Há força em toda voz…” e seu texto. O layout desktop conserva as duas colunas.

Os 12 testes Node passaram antes da troca; backup privado em `/var/backups/ozqara-site/intro-176614a-20261213T200224Z`, com a versão anterior preservada. A página inicial de `ozqara.com` respondeu 200 e entregou a marcação nova; os dois arquivos CSS publicados correspondem integralmente ao build validado. Serviço ativo. Esta rodada não modificou convites ou pagamentos.

## Abordagens pelo WhatsApp e teste individual — 13/12/2026

Origem atualizada para `/opt/ozqara-site/releases/outreach-1219b0f`. As dez variações usam a apresentação **Tessa Valcour, AV da OZQARA**, fatos verificados do Instagram e o fechamento especial aprovado. Há confirmação manual de envio e comparação de aberturas únicas, avanços, aceites e pagamentos. [Operação e limites das métricas](MENSAGENS_WHATSAPP.md).

Passaram 17 testes Node no Windows e na VPS, tipos, formatação, build e os quatro percursos Playwright, incluindo acessibilidade, prévia sem contagem e visitas repetidas. O backup consistente do estado e da chave está em `/var/backups/ozqara-site/outreach-1219b0f-20261213T220932Z`; a versão anterior foi preservada.

A pedido do usuário, somente o convite existente da Zilvone foi personalizado. O mesmo token foi preservado; carta e mensagem usam a criação do Projeto Vozes Livres, confirmada na bio pública do Instagram. A variação V07 apresenta uma pauta como sugestão. O estado permaneceu no envelope, com condição inicial de €147. O domínio público confirmou a carta nova por HTTP 200. O cadastro de produção continua com uma única pessoa; a lista de 50 contatos não foi importada. A mensagem está preparada, sem envio confirmado. A cópia privada anterior à edição individual está em `/var/backups/ozqara-site/zilvone-outreach-20261213T221007Z`.

## Apresentação somente pelo nome — 13/12/2026

A origem passou para `/opt/ozqara-site/releases/tessa-0bd5970`. Por preferência do usuário, a apresentação das dez variações agora é **Sou a Tessa Valcour.**, com equivalentes em inglês e francês. Tipos, formatação, os cinco testes de mensagens, build e os 17 testes da VPS passaram. Backup do estado em `/var/backups/ozqara-site/tessa-0bd5970-20261213T221733Z`.

A carta e o rascunho da Zilvone também foram atualizados, preservando o endereço, a variação e o estado do convite. A API do domínio público confirmou a carta nova. O rascunho segue sem envio confirmado; nenhum outro contato foi adicionado. A cópia anterior à edição individual está em `/var/backups/ozqara-site/zilvone-tessa-20261213T221748Z`.

## Convite escolhido com apresentação no fechamento — 13/12/2026

Versão ativa: `/opt/ozqara-site/releases/person-ed12e99`. O fechamento das dez abordagens originais passou para **Por isso, criei esse convite especialmente para você:**. Foi acrescentada a V11, **A pessoa por trás do projeto**, por escolha manual, com o texto aprovado pelo usuário: gancho sobre o projeto, apresentação da trajetória e, ao final, **Eu sou a Tessa Valcour, da OZQARA, e criei esse convite especialmente para você:**. A proposta em duas etapas foi adiada.

Passaram tipos, formatação, build, 18 testes Node no Windows e na VPS e o percurso Playwright com importação da V11, confirmação de envio, prévia sem contagem e abertura única. O convite da Zilvone manteve o mesmo token e o envelope; a carta nova foi conferida pela API do domínio público. Mensagem ainda sem envio confirmado, com apenas uma pessoa cadastrada. Backup anterior à edição individual: `/var/backups/ozqara-site/zilvone-personal-20261213T222958Z`.

A primeira ativação esgotou o espaço do servidor ao duplicar dependências e o serviço ficou temporariamente indisponível. O serviço anterior foi restabelecido e cópias idênticas criadas nesta sessão foram substituídas por links, liberando cerca de 1,8 GB. A ativação final concluiu com ambas as portas saudáveis e backup consistente em `/var/backups/ozqara-site/person-ed12e99-resume-20261213T222949Z`. Os dados foram preservados. `node_modules` das versões `outreach-1219b0f`, `tessa-0bd5970` e `person-ed12e99` aponta para a cópia da versão `criei-ab77e79`; essa base precisa permanecer disponível. Antes de novos deploys, conferir espaço e reutilizar dependências quando o lockfile for idêntico.

## Frase pessoal no envelope — 13/12/2026

Origem atualizada para `/opt/ozqara-site/releases/envelope-338fc96`, com a frase **Esta foi escrita especialmente para você, Zilvone.** no convite em português. O nome continua dinâmico e em `<strong>`. Build, tipos, formatação e os 18 testes da origem passaram; o bundle com a frase nova foi conferido no domínio público. O convite da Zilvone permaneceu no mesmo endereço e no envelope fechado. Backup em `/var/backups/ozqara-site/envelope-338fc96-20261213T223141Z`. A publicação verificou espaço livre e compartilhou as dependências existentes.

## Prévia isolada para conferência — 13/12/2026

Versão ativa: `/opt/ozqara-site/releases/preview-d4caa87`. O parâmetro `preview=1` agora simula envelope, carta, revista, ofertas, recusa, capa e aceite apenas na aba, sem alterar estado, revisão, decisões, pagamentos ou métricas do destinatário. A API recusa ações marcadas como prévia, inclusive de clientes antigos. O botão **Prévia do convite** abre esse modo; recarregar reinicia apenas a simulação. A conversa de pagamento e os acessos reais não são acionados.

Passaram tipos, formatação, build, 18 testes Node no Windows e na VPS e os quatro percursos Playwright. O teste de navegador percorreu a prévia até a recusa, capa e aceite simulado e comparou a projeção original, que permaneceu intacta. A carta real da Zilvone também foi aberta na prévia pelo navegador integrado e o estado real continuou `sealed`, revisão 22 e valor inicial €147. Backup em `/var/backups/ozqara-site/preview-d4caa87-20261213T224117Z`. O painel privado foi conferido em `http://127.0.0.1:3101/operacao/` por túnel SSH somente em loopback.

A mensagem aprovada foi enviada à Zilvone pelo navegador integrado às 22:35 e o envio foi registrado na operação para a variação V11. Essa confirmação de envio permanece separada de abertura e aceite do convite.

## Desenvolvimento da carta personalizada — 13/12/2026

Origem atualizada para `/opt/ozqara-site/releases/letter-e812f48`. A edição da carta no painel aceita até 6000 caracteres; cadastro inicial e mensagem padrão do lote mantêm o limite anterior. A carta da Zilvone passou a desenvolver a proposta com fatos públicos da entrevista sobre Diplomacia Feminina e da página oficial do Fórum SABE, aplicando os princípios dos capítulos 12, 14, 16, 18 e 21 de The Boron Letters. [Critérios para as próximas cartas](CARTAS_PERSONALIZADAS.md).

O texto publicado tem 301 palavras e 1831 caracteres. A abordagem já enviada, sua variação e a confirmação de envio foram preservadas; somente a carta foi editada. Estado real `sealed`, revisão 23, mesmo endereço e valores. A carta completa foi conferida no navegador integrado pela prévia isolada e o estado real permaneceu intacto. Passaram tipos, formatação, build e os 18 testes Node no Windows e na VPS, incluindo salvamento de uma carta maior que 800 caracteres, preservação da mensagem enviada e recusa de conteúdo acima de 6000 sem perda do texto anterior.

Backup do estado em `/var/backups/ozqara-site/letter-e812f48-20261213T225012Z`; cópia anterior à edição individual em `/var/backups/ozqara-site/zilvone-expanded-letter-20261213T225035Z`. Texto e fundamentação com fontes e momentos da entrevista estão nos arquivos locais da pasta `outputs/convites/zilvone`, fora deste repositório.

## Fechamento pessoal e assinatura cursiva — 13/12/2026

Versão ativa: `/opt/ozqara-site/releases/signature-9c3603c`. A carta recebeu saudação com vírgula e despedida pessoal, com **Com carinho,** e **Tessa Valcur** em fonte cursiva Allura. A fonte e sua licença OFL são servidas localmente; o nome continua como texto acessível. A marca vem abaixo do nome e o botão de continuidade fica separado da assinatura. Os últimos parágrafos da carta da Zilvone foram ajustados para uma despedida natural, retirando a instrução de interface e o nome comum duplicado.

Build, tipos, formatação e os 18 testes da origem passaram. A conferência no navegador integrado confirmou a despedida e a fonte `InvitationHand` carregada, com assinatura em 55 px no desktop. Link, mensagem enviada e estado da destinatária foram preservados. Estado real `sealed`, revisão 24, carta com 1620 caracteres. Backup em `/var/backups/ozqara-site/signature-9c3603c-20261213T230033Z`; cópia anterior à edição da carta em `/var/backups/ozqara-site/zilvone-signature-20261213T230113Z`.

## Revisão da estrutura da carta — 13/12/2026

Origem atualizada para `/opt/ozqara-site/releases/structure-b8226ac`. O modelo da carta começa pela saudação, usada como título acessível, sem o título genérico e a chamada de edição. A assinatura cursiva e o botão posterior foram preservados. Na carta da Zilvone, a proposta aparece no segundo parágrafo, os fatos sustentam a pauta sobre escrita e acolhimento, e a utilidade da matéria antecede os formatos.

Passaram tipos, formatação dos arquivos alterados, build, o percurso Playwright de abordagem e prévia isolada e os 18 testes da origem. A conferência no navegador integrado mostrou o texto novo, saudação em 21 px e fonte da assinatura carregada. A carta tem 1114 caracteres, revisão 25; estado real `sealed`, mesmo endereço, mensagem enviada e métricas preservados após a prévia. Backup consistente em `/var/backups/ozqara-site/structure-b8226ac-20261213T233018Z`; cópia anterior à edição individual em `/var/backups/ozqara-site/zilvone-structure-20261213T233024Z`. A publicação reutilizou as dependências existentes após conferir lockfile e espaço disponível.

## Primeiros cinco convites e abordagem específica — 14/12/2026

A versão `/opt/ozqara-site/releases/specific-0fcc1a9` acrescentou a V12, **Fato específico e proposta editorial**, em português, inglês e francês. É uma escolha manual, com atribuição própria, detalhe com fonte e pauta obrigatórios; as dez opções automáticas e as mensagens anteriores continuam preservadas. Passaram tipos, build, formatação, os 19 testes Node no Windows e na origem e o percurso Playwright com importação da V12, confirmação de envio e prévia sem contagem.

As primeiras cinco linhas do CSV selecionado foram cadastradas por lote idempotente, sem importar o restante da lista. As cinco cartas foram desenvolvidas após a pesquisa e as cinco mensagens V12 ficaram preparadas, sem envio. O usuário confirmou explicitamente os vínculos de perfil antes marcados como prováveis. Três convites usam português e dois usam francês, conforme o conteúdo dos perfis; os cinco permanecem em `sealed`, revisão 2 e condição inicial de €147. O convite e a mensagem anterior da Zilvone foram preservados.

A prévia isolada foi conferida no navegador integrado em português e francês. Textos, fontes, limites da pesquisa, links de prévia e mensagens finais estão nos arquivos locais de `outputs/convites/primeiros-5-2026-12-14`, fora deste repositório. Backup da publicação em `/var/backups/ozqara-site/specific-0fcc1a9-20261214T012351Z`; snapshots da preparação em `/var/backups/ozqara-site/first-five-20261214T012356Z` e `/var/backups/ozqara-site/first-five-20261214T012522Z`.

## Continuidade sem apresentação repetida — 14/12/2026

Origem atualizada para `/opt/ozqara-site/releases/intro-469d90a`, com o código enviado à `main`. O botão **Conhecer a revista** permanece após a carta e foi retirado da proposta e da etapa de pagamento, junto da lógica de retorno à apresentação. O restante do percurso e os valores foram preservados.

Passaram tipos, formatação, build, dois percursos Playwright (prévia isolada e jornada editorial completa) e os 18 testes da origem. A prévia em `ozqara.com` mostrou a proposta de €147 sem o botão repetido; a comparação integral da projeção real antes e depois confirmou estado, revisão e conteúdo preservados. Backup consistente em `/var/backups/ozqara-site/intro-469d90a-20261214T011441Z`; versão anterior preservada e dependências reutilizadas por symlink. Evidência privada em `.local/continue-preview-validation.json`.

## Retorno ao topo no convite — 14/12/2026

Origem atualizada para `/opt/ozqara-site/releases/intro-d58f736`, com o código enviado à `main`. As mudanças de etapa e de contribuição retornam ao topo e focam o título antes da pintura da nova tela. O comportamento é compartilhado pelo fluxo real e pela prévia. Interesse em capa e consultas sem mudança de etapa preservam a posição de leitura.

Passaram tipos, formatação, build, dois percursos Playwright e os 19 testes Node da origem. A jornada local verificou também a confirmação fictícia de pagamento recebida pela consulta automática, sem recarregar a página. O navegador integrado em `ozqara.com` observou `scrollY = 0` ao entrar na carta, apresentação e proposta pela prévia; a projeção real antes e depois permaneceu idêntica. Backup em `/var/backups/ozqara-site/intro-d58f736-20261214T020952Z`, com versão anterior e dependências preservadas. Evidência privada em `.local/scroll-preview-validation.json`.
