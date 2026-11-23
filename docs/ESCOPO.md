# Site OZQARA — versão local para validação

Autorização: Leonardo pediu implementação de todo o fluxo, usando Mastermind, em pasta e repositório próprios, com validação ao concluir localmente. Sem publicação ou alteração da VPS.

Fontes: overview, requisito REQ-I18N-001 e decisões i002–i005 do repositório editorial; direção v002 e desenho d003 aprovados. Cópias das especificações em `docs/requisitos/`. O design do convite e as ampliações multilíngues são implementação proposta para validação, sem aceite presumido.

Entregas: site editorial; catálogo e busca; convite animado e preços sucessivos apenas após recusa; interesse em capa separado; confirmação manual de pagamento; cartão com QR e URL estável; acesso ao grupo Telegram; integração isolada com Vila; recebimento F02; revisão/aprovação no idioma da pessoa; versões PT/EN/FR; PDFs; publicação após validações; arquivo e fechamento assistidos. Instagram permanece adiado.

Arquitetura: Next.js exporta as páginas públicas e interfaces; serviço Node em loopback serve os arquivos e mantém estados privados em SQLite. Console exige sessão local e proteção de origem nas alterações. A integração usa código da Vila preservado, sem importar credenciais, dados ou configurações de produção. Originais e artefatos privados não entram no build público nem no Git.

A geração de texto/tradução aceita conteúdo preparado e revisão registrada; não inventa traduções nem chama modelos sem configuração. Os PDFs são gerados a partir das versões revisadas. Não há promessa de transferência financeira automática, criação automática de grupos ou exclusão automática no Telegram.

O método Mastermind registra o projeto, os artefatos, a verificação e o checkpoint. Aprovações humanas não serão fabricadas; a entrega local permanece proposta para Leonardo validar. Os registros operacionais ficam fora do Git, e o relatório verificável de entrega entra em `docs/VALIDACAO.md`.
