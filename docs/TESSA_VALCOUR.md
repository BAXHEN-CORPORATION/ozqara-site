# Tessa Valcour — apresentação e referência

A página pública `/tessa-valcour/` apresenta a assistente virtual da OZQARA em português, inglês e francês. Inclui quem somos, função, princípios de personalidade, identificação do retrato gerado por IA, responsabilidade humana, perguntas frequentes e contato por e-mail. O rodapé do site oferece acesso à página. Não há chat automático nesta entrega.

A identidade nominal existente foi mantida: Tessa Valcour, assistente virtual da OZQARA, definida em 13/12/2026. A aparência e a personalidade detalhada são a primeira proposta de 17/12/2026, autorizada para publicação com ajustes posteriores. A aceitação estética permanece pendente de feedback.

## Recursos

O retrato público otimizado e o cartão de compartilhamento ficam em `public/characters/tessa-valcour/`, com versão `v001`. Os textos estão em `src/lib/tessa-copy.ts`; a página usa a seleção de idioma existente. O servidor inclui metadados de compartilhamento localizados no HTML inicial.

O pacote completo fica na área privada ignorada pelo Git: `private/characters/tessa-valcour/v001/`. Contém retrato-base, folha de corpo inteiro e ângulos, dez expressões individuais, folhas de conferência, ficha de personalidade, prompts e manifesto com hashes, geometria e situação de revisão. O ZIP fica no diretório imediatamente superior. Apenas as duas imagens de uso público entram no repositório e no deploy.

Para novas cenas, usar `tessa-master-v001.png` como referência principal e acrescentar a folha de ângulos ou expressão quando necessário. Conferir continuidade do rosto, cabelo, acessórios e figurino em cada resultado. O pacote é referência visual; não inclui voz, modelo 3D ou animação de fala.

## Verificação

O percurso Playwright cobre identificação virtual, imagem e MIME, contato, perguntas acessíveis sem JavaScript, idiomas PT/EN/FR, navegação pelo rodapé, largura de 320/390/768 px e acessibilidade WCAG A/AA. A publicação mantém o fluxo existente de backup e troca da versão na origem; não altera contatos ou permissões de participantes.
