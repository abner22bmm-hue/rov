Testei em **1440×900, 390×844 e 844×390**, com cliques, roda e toque emulado.  
B1–B3 não apresentaram regressão nos fluxos verificados; nenhum novo bloqueio de contato.  
**Novos achados: 0 GRAVE · 0 ALTO · 1 MÉDIO · 0 BAIXO.**

MÉDIO | `/#contato`, `form button[type="submit"]`, 1440×900; `src/scripts/effects/formulario.ts:229` | Clique duplo/triplo abre o WhatsApp, limpa os campos e substitui o sucesso por três erros de preenchimento, dando impressão de falha. | Enviar vazio, preencher corretamente e clicar duas/três vezes com intervalo de 90 ms; também reproduzido com movimento reduzido. | Manter a proteção contra reenvio durante a sequência de cliques e preservar o sucesso até uma nova edição.

Evidência: [clique único com sucesso](/tmp/banca-usuario-confuso/form-normal-1-cliques.png) versus [clique duplo com três erros](/tmp/banca-usuario-confuso/form-normal-2-cliques.png). Os [resultados registrados](/tmp/banca-usuario-confuso/desktop-final.json) confirmam zero campos inválidos no clique único e três no duplo/triplo.

Demais verificações:

- **B1 — nada encontrado de novo:** inspeção visual do hero nos três tamanhos; não refiz a medição completa de contraste.
- **B2 — nada encontrado:** abertura direta de `#solucoes` e `#contato` mostrou conteúdo em desktop e celular.
- **B3 — nada encontrado:** ativar movimento reduzido perto de y=1300 e voltar ao topo preservou título e CTAs.
- **Navegação e rolagem — nada encontrado de novo:** testei menu, oito capítulos, CTAs repetidos, reversões rápidas e paradas nas cenas/transições.
- **Validação — nada encontrado de novo:** envio vazio, telefone com letras, apagar e reenviar. Não há campo de e-mail; uma string de e-mail no WhatsApp foi rejeitada.
- Testei voltar, recarregar e girar o celular; os problemas já catalogados não foram repetidos.

[Relatório completo e índice das evidências](/tmp/banca-usuario-confuso/relatorio.md). Destinos do WhatsApp foram interceptados para verificar abertura e mensagem, sem enviar conversa. Repositório sem alterações; servidor 4100 continua respondendo HTTP 200.