# OZQARA — site e fluxo editorial local

[Configuração de hospedagem na Netlify e na VPS](docs/HOSPEDAGEM.md).

Versão para Leonardo validar. Repositório independente, criado em 23/11/2026. O site e o console usam dados fictícios de demonstração; nenhum serviço da VPS foi alterado.

## Abrir a versão local

Pré-requisitos: Node.js 24+, pnpm 10.13.1 e Python 3.13 com Pillow e pypdf.

```powershell
pnpm install --frozen-lockfile
python -m pip install -r integrations/requirements.txt
pnpm build
pnpm demo
pnpm start
```

- [Roteiro de validação](http://127.0.0.1:3100/validacao/).
- [Site público](http://127.0.0.1:3100/).
- [Operação editorial](http://127.0.0.1:3100/operacao/).
- [Vila de validação isolada](http://127.0.0.1:3102/).

O comando `start` abre o site em loopback e inicia a cópia local da Vila na porta do site + 2. `OZQARA_START_VILA=0` desativa esse console auxiliar. O transporte externo da Vila permanece desligado; o ensaio não envia mensagens ao Telegram. `pnpm demo` é idempotente e prepara links em `private/demo-links.json`, exibidos no roteiro de validação.

## O que funciona

- Início editorial com a base visual v002; catálogo de edições, sumário, assuntos, perfis autorizados e busca Conecte-se com sinônimos. Estados vazios quando não há histórias publicadas.
- Convite com envelope animado, nome e mensagem específica opcional. €147 aparece primeiro; €97 e €47 só aparecem após as recusas correspondentes. Mesma participação em todas as condições; interesse em capa registrado separadamente.
- Entre a carta pessoal e a proposta, uma apresentação em PT/EN/FR explica a revista, seu propósito, a edição e a permanência das histórias. A etapa é preservada ao recarregar e pode ser relida na proposta.
- Convites em lote, com prévia de até 1000 pessoas, lista/Excel/CSV, nome e telefone opcional, links individuais, histórico recuperável e exportação CSV. Em `/operacao/`, abra **Convites em lote**. Aceita um CSV com apenas `nome;telefone`. [Regras e roteiro](docs/CONVITES_E_PERFIL.md).
- Dez variações de abordagem pelo WhatsApp, personalizadas com fatos verificados do Instagram e fechamento especial. Distribuição automática entre variações compatíveis, mensagem para copiar, confirmação manual de envio e comparação de aberturas únicas, avanços, aceites e pagamentos. [Preparação, importação e métricas](docs/MENSAGENS_WHATSAPP.md).
- Condição aceita persistida, mensagem para WhatsApp e confirmação do pagamento pela equipe. Não existe checkout nem consulta bancária. Número real configurável em `.env.local` conforme `.env.example`.
- Cartão PDF com QR após confirmação, acesso ao grupo privado quando vinculado e URL de espera criada imediatamente. O QR aponta somente para o endereço público da matéria.
- Integração isolada com a Vila existente: caso no idioma da pessoa, exportação F02 com hashes, recibo e validações. Ensaio guiado de texto ou uso do console da Vila para inspeção e recebimento assistido pela equipe.
- Área de atuação e assuntos respondidos pelo participante na Vila antes dos detalhes da matéria, após o pagamento. O operador não precisa conhecer esses dados para criar convites. Reaproveitar participações anteriores está no backlog.
- Redação no idioma do participante, link privado de revisão, pedidos de ajuste e aprovação da revisão exata. Mudanças da fonte ou da fotografia retiram a prontidão das derivações.
- Versões editoriais PT/EN/FR, revisão das traduções, PDFs por matéria e edição completa no idioma selecionado. Texto traduzido é inserido e conferido pela equipe; não há fornecedor de tradução automática configurado.
- Seleção da página e do PDF pelo navegador, normalização regional e fallback inglês. Links manuais de idioma são respeitados. A preferência do leitor não altera o atendimento do participante.
- Fotografia validada e autorizada da Vila: derivada JPEG sem EXIF, crédito, prévia na aprovação e inclusão no PDF. Originais e relatórios continuam privados.
- Publicação bloqueada até pagamento, recebimento, aprovação, traduções e autorizações. Perfil e contato dependem de permissões separadas.
- Arquivo com F02 atualizado, interações realmente capturadas, eventos editoriais, PDFs e manifesto; pausa dos lembretes e teste de recuperação. Encerramento do grupo registrado após ação humana e confirmação da cópia independente. A matéria continua na mesma URL.

## Roteiro recomendado

Comece em `/validacao/`: abra um convite, recuse a primeira condição e aceite a seguinte. No console, atualize os registros e confirme o recebimento **fictício**. Acesse o cartão e o endereço de espera antes de enviar materiais.

Na etapa Materiais, crie o caso da Vila e use o recebimento de demonstração. A simulação é identificada, sem fotografias e sem transporte real. Prepare o texto, gere o link de revisão e aprove pela tela do participante. Insira as outras duas versões e registre sua revisão. Na última etapa, registre as autorizações com sua referência e publique localmente. Confira o mesmo endereço de espera e os PDFs nos três idiomas. Arquivo e encerramento têm suas próprias conferências.

Para fotografias, receba/valide na Vila, registre créditos e direitos, conclua a entrega e consulte os materiais no site. Somente imagens utilizáveis com autorização atual podem ser selecionadas. Scanner indisponível ou arquivo bloqueado continua pendente; a simulação de texto não dispensa essas verificações.

## Organização e dados

A leitura pública possui alternativa de HTML para navegadores sem JavaScript, com resumo, índice e links de PDF. O convite e o console usam JavaScript para as interações e alterações de estado.

`src/app` e `src/components`: interfaces Next.js exportadas. `src/domain`: contratos e regras. `server`: HTTP local, SQLite, estados, projeção pública e PDFs. `integrations`: cópia isolada da Vila e adaptadores. `tests`: integração, navegador e fotografia. `docs/requisitos`: consolidação das especificações usadas.

O Node serve `out/`, APIs e os endereços estáveis de matérias, pessoas e assuntos. As interfaces são estáticas, mas o percurso completo depende desse serviço de estado; hospedar apenas `out/` não substitui a API. A API pública entrega somente projeções autorizadas. Não há formulário/ZIP de captura para o participante.

Banco, arquivos, recibos, artefatos gerados, tokens, registros Mastermind e evidências transitórias ficam fora do Git. A cópia do código da Vila não inclui dados ou credenciais de produção. O console local não é um painel multiusuário exposto na internet.

Para recuperar os links dos lotes, preserve também `private/batch-key.bin` com o banco na cópia privada de segurança. Os resultados recuperáveis são cifrados; a chave não pode ser reconstruída a partir dos hashes dos convites.

## Verificação

```powershell
pnpm verify
pnpm test:e2e
python -X utf8 -m unittest discover -s integrations/vila -p test_intake.py -v
python -X utf8 -m unittest discover -s tests -p test_photo.py -v
```

Os testes de navegador usam Microsoft Edge instalado, em modo headless, porta 3210 e banco fictício separado. Evidências transitórias ficam em `test-results/`. [Resultados e limites da validação](docs/VALIDACAO.md).

## Mastermind e aceite

Foram usadas as skills locais `mastermind-orchestrator` e `mastermind-checkpoint`, com o runtime e método `120x-plus@0.1.0`. Escopo, artefatos e verificações estão registrados no projeto local Mastermind; o escopo materializado está em [ESCOPO.md](docs/ESCOPO.md). Em 13/12/2026, Leonardo aprovou expressamente o fluxo local existente. As novas telas de lote seguem para sua validação. Esse aceite não declara aprovados o método completo de 16 etapas, os termos definitivos ou uma implantação externa.

[Proveniência técnica](docs/PROVENIENCIA.md) · [Backlog de Instagram](docs/requisitos/BACKLOG.md).

Antes da operação real: validar esta versão, concluir copy/termos/retenção, configurar canais e transporte, integrar a operação real da Vila e definir domínio, hospedagem, autenticação da equipe e publicação externa. Instagram permanece adiado.
