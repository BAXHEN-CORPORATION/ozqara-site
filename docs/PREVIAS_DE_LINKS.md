# Prévias de links — OZQARA

Os convites enviam metadados Open Graph no HTML inicial, antes do JavaScript. O título contém o nome cadastrado e a imagem mostra um envelope fechado da OZQARA, com esse nome, selo, cores e fontes da marca. A descrição convida a abrir o envelope. Textos e imagem seguem o idioma do participante: português, inglês ou francês.

A prévia não mostra carta, telefone, pesquisa do Instagram, valores, condições de apoio, pagamento ou materiais editoriais. Links comuns e links atribuídos às mensagens resolvem a mesma participação. Os endereços existentes são preservados; o modo `preview=1` também é mantido quando presente. A leitura do HTML e da imagem não registra visita, avanço, aceite ou confirmação de envio.

Os demais links públicos recebem imagem da revista e metadados no idioma selecionado. Matérias publicadas utilizam título e resumo públicos. Links inválidos recebem a apresentação genérica, sem nome de participante.

## Imagens

As imagens são PNG de 1200 × 630, limitadas a menos de 600 KB. A geração usa Pillow e as fontes já distribuídas com o site; não consulta serviços externos. Há cache em `link-previews/`, dentro da pasta persistente privada. A gravação é atômica e a geração limita a concorrência.

O endereço da imagem personalizada contém identificadores opacos, sem o token que abre o convite. O servidor confere a chave da imagem contra o cadastro atual antes de acessar o cache. Mudanças de nome, idioma ou token produzem outra chave; mudanças de contribuição e de etapa não expõem essas decisões na imagem. A resposta da imagem tem `noindex, nofollow`; os metadados também incluem dimensões, tipo, texto alternativo e URL absoluta no domínio configurado.

Ao alterar a arte no futuro, atualize a versão `design` em `server/link-preview.ts` e a URL da imagem genérica para renovar caches externos. O cache das imagens pode ser recriado a partir do cadastro e não substitui o backup do banco e da chave dos lotes.

## Verificação

O ensaio HTTP imita o agente do WhatsApp, confere o nome escapado no cabeçalho, o domínio canônico, o PNG e seu tamanho, GET/HEAD, cache concorrente, preservação da participação e dos eventos, links de mensagens, ausência de dados privados e recusa de imagens antigas após mudar a identidade exibida. O navegador percorre a prévia e verifica que os metadados não introduzem erros de hidratação. A inspeção visual utiliza uma imagem real produzida pelo mesmo gerador.

O WhatsApp decide se exibe a prévia, conforme o cliente, configurações e dados disponíveis; a conformidade do site não permite garantir a exibição em todos os dispositivos. Links previamente consultados também podem continuar associados a uma prévia em cache. Esta implementação não envia mensagens nem registra envios de convite.

Referências: [requisitos de prévia do WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews) e [protocolo Open Graph](https://ogp.me/).
