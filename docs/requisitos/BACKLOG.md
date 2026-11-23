# OZQARA — backlog

**Atualizado:** 23/11/2026 · Europe/Lisbon. [Voltar ao overview de construção](OVERVIEW.md).

O [requisito de matérias e PDFs em português, inglês e francês](REQUISITOS_MULTILINGUES.md) integra o planejamento ativo. O adiamento abaixo se aplica à conferência de engajamento no Instagram.

## BL-IG-001 — Conferir interação de um participante com um post

**Estado: adiado, fora da primeira entrega.** Origem: pedido de Leonardo para documentar a possibilidade de confirmar se um participante específico curtiu e compartilhou um post do Instagram da OZQARA. Nenhuma integração foi implementada e nenhuma conta foi conectada ou verificada nesta rodada.

**Objetivo:** relacionar uma participação editorial, um perfil do Instagram e um post exato da OZQARA, mantendo evidências separadas para curtida e compartilhamento. O pedido não definiu campanha, benefício, desconto ou exigência de engajamento. Este item não altera as condições de publicação de quem pagou e entregou os materiais.

### Limite da pesquisa atual

A referência oficial de mídia apresenta contagens como `like_count` e `shares_count`, sem uma lista geral dos perfis que curtiram ou compartilharam. Essas contagens não confirmam a ação de um participante específico. Não planejar uma checagem universal automática com base nelas. [Meta — IG Media](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media).

Há eventos de comentários que incluem autor, texto e mídia. São uma possível base para verificar **um comentário**. `message_reactions` se refere a reações em mensagens; `mentions` documenta menções em comentários/legendas, sem representar sozinho um comprovante de compartilhamento em Story. [Meta — Webhooks do Instagram](https://developers.facebook.com/docs/graph-api/webhooks/reference/instagram).

Mensagens podem incluir referência a Story e remetente. Isso permite investigar uma conferência assistida de Story com marcação, sujeita à modalidade de integração, acesso e permissões. Não garante captura de todo compartilhamento nem prova que o post solicitado foi compartilhado: é necessário conferir o conteúdo. [Meta — Message](https://developers.facebook.com/docs/graph-api/reference/v27.0/message).

Fontes reconsultadas em 23/11/2026. Não houve teste com a conta da OZQARA; revalidar capacidades e permissões quando este item entrar em implementação.

### Abordagem candidata, ainda não escolhida

| Parte | Tratamento proposto |
| --- | --- |
| Identificação | Associar o perfil ao participante com confirmação; um `@` digitado, sozinho, não comprova controle da conta |
| Post de referência | Registrar URL/ID exato do post da OZQARA e a ação solicitada |
| Curtida | Conferência da equipe no Instagram, quando a lista de curtidas estiver disponível; guardar quem verificou e quando |
| Compartilhamento | Propor compartilhamento do post exato nos Stories com marcação da OZQARA; conferir autor e conteúdo efetivo |
| Aviso/evidência | Telegram pode receber aviso, link ou imagem como apoio; print ou declaração não gera confirmação automática |
| Automação parcial | Avaliar recebimento de eventos de mensagens/Story e encaminhamento para revisão humana; não prometer cobertura total |
| Alternativa | Comentário com código individual e neutro, se o objetivo puder ser redefinido; essa alternativa comprova comentário, não curtida nem compartilhamento |

Compartilhamento por Direct, repost e Story são ações diferentes. A modalidade que conta ainda precisa ser decidida. A proposta de Story com marcação não foi aprovada como regra de campanha. Código de comentário, se adotado, não deve conter acesso privado ou informação financeira.

### Registro mínimo proposto

- Participante, edição, perfil associado e forma de confirmação do vínculo.
- URL/ID do post-alvo e modalidade de compartilhamento solicitada.
- Estado separado por ação: `pendente`, `em_revisao`, `confirmada`, `nao_confirmada` ou `inconclusiva`.
- Método, evidência disponível, origem/ID do evento quando houver, data da ação quando conhecida e data da conferência.
- Responsável pela conferência, justificativa e histórico de correções.
- Prazo e finalidade de conservação das evidências, a definir antes do uso real.

`nao_confirmada` exige uma conclusão documentada da conferência; silêncio de API não basta. Ausência de evento, conta privada, conteúdo expirado, erro ou conteúdo inacessível ficam pendentes de revisão ou inconclusivos. Não inferir que a pessoa deixou de cumprir a ação.

### Critérios de aceite para uma implementação futura

1. A conferência usa participante/perfil e post-alvo corretos; interação com outro post não conta.
2. Curtida e compartilhamento têm estados independentes. Uma ação não confirma a outra.
3. Marcação da OZQARA só confirma o compartilhamento pretendido depois de verificar o post efetivamente mostrado.
4. Print ou declaração isolada fica identificado como evidência apresentada, sem confirmação automática.
5. Indisponibilidade, expiração ou ausência de webhook não gera reprovação automática; existe tratamento manual.
6. Eventos repetidos não duplicam confirmações; toda revisão registra responsável, data e motivo.
7. A alternativa de comentário, se escolhida, é descrita e contabilizada como comentário.
8. Tokens e evidências privadas não são publicados no site, no cartão ou na URL pública da matéria.
9. A funcionalidade não bloqueia pagamento, coleta ou publicação por uma regra que não tenha sido explicitamente definida.

Esses critérios são planejamento; não foram executados testes de integração ou validações de participantes reais.

### Decisões para retomar o item

Definir o objetivo da ação, a modalidade de compartilhamento, o perfil profissional responsável, a integração e permissões disponíveis, o método de associação do perfil e o responsável pela conferência. Comparar o custo da automação com a operação manual em um piloto pequeno antes de escolher a solução. Uma eventual relação com benefício ou condição comercial exigirá definição própria; não foi estabelecida nesta conversa.

**Próxima ação somente quando priorizado:** ensaio com post e participantes de teste, registrando o que de fato pode ser observado. Até lá, manter como backlog, sem dependência nas entregas do [site](OVERVIEW.md).
