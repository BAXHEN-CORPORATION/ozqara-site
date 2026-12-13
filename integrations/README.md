# Vila editorial — integração local isolada

`vila/` contém uma cópia do código do piloto OZQARA existente em `../village` no repositório editorial em 23/11/2026. Nenhum dado, token, credencial, config privada, banco ou arquivo de participante foi copiado. `vila_bridge.py` reutiliza o domínio e a exportação F02 em um banco próprio sob `private/vila/`; `run_vila.py` abre o console de validação no endereço local.

O bridge não carrega configuração do transporte: não envia mensagens externas ou consulta a VPS. O caso guarda o idioma preferido e só é criado após a confirmação manual no site. Uma entrega só é importada após recibo, estado capturado, ausência de bloqueios e conferência de hashes do pacote F02. Exportações de outras participações não são aceitas.

Atualização local de 13/12/2026: coletas novas solicitam `area` e `topics` ao participante antes de contexto/relato. Perguntas e validações em PT/EN/FR. O F02 transfere as respostas ao site; coletas antigas sem `config.profileRequired` preservam seus campos anteriores. A área e os assuntos não vêm do cadastro do convite. [Contrato e validações](../docs/CONVITES_E_PERFIL.md).

O botão de demonstração só funciona no modo de ensaio e em caso `sandbox`. Ele reutiliza perguntas, autorizações e recibo do domínio com transporte fictício; não valida fotografias, comprova pagamentos reais ou representa uma pessoa real. Validação de arquivos continua no código da Vila e exige scanner disponível e parsers no ambiente. Para instalar os parsers locais: `python -m pip install -r integrations/requirements.txt`.

Para operação real, usar transporte dedicado e integração autenticada, configurar aviso/retensão e confirmar grupos com os membros corretos. Isso requer validação operacional e configuração explícita; o código local não substitui nem altera a Vila em produção.
