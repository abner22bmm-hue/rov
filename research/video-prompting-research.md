# Pesquisa: prompts de vídeo por keyframes (primeiro + último frame) — Gemini Omni 1.2 Flash e Seedance 2.0

Data: 2026-11-15. Verificado contra docs oficiais via curl: DeepMind (model card e prompt guide), BytePlus ModelArk (Seedance 2.0 / 2.5 / tutorial / prompt guide), fal.ai (llms.txt dos modelos). **Não acessíveis:** docs da Gemini API em ai.google.dev (redireciona para aistudio.google.com, bloqueado) e Vertex AI em docs.cloud.google.com (bloqueado). Itens que dependem dessas páginas estão marcados "não verificado (oficial)".

## 1. Google — Gemini Omni 1.2 Flash

**Nome e família (confirmado):** "Gemini Omni 1.2 Flash", família **Gemini Omni**, baseado em Gemini Omni Flash, publicado em 5/11/2026. Parte da série Gemini 3. Não é Veo. Model card: https://deepmind.google/models/model-cards/gemini-omni-1-2-flash/
- Model ID `gemini-omni-1.2-flash`: vem de fonte secundária (imprensa/EvoLink), não consta no model card. Não verificado (oficial).
- **Canais oficiais:** app Gemini, Gemini Enterprise, Google AI Studio, YouTube, Flow, Google Cloud/Vertex AI, Gemini API, Google Workspace (model card acima).
- **Entradas/saídas (model card):** texto, imagens, áudio e vídeo; saída vídeo de alta resolução com áudio. SynthID aplicado. Limitações detalhadas remetem ao model card do Omni Flash.

**Parâmetros (secundário, não confirmado nas docs oficiais da API):** duração 3–15 s (com first+last frame, 3–10 s); nativo 360p/720p, upscale para 1080p/4K; 24 fps; 16:9 e 9:16; até 10 imagens + 3 vídeos de referência (AI Studio: 6 imagens); preço ~US$0,07/s em 720p. Fonte: https://github.com/Evolink-AI/awesome-gemini-omni-1.2-flash-API-guide-and-prompt e matérias de imprensa. Seed, sintaxe exata de first/last frame na API Gemini/Vertex: **não verificado (oficial)**. Sintaxe de referência no prompt, confirmada no guia oficial: tags `<video>`, `<image>`, `<audio>` (ex.: "The birds from <video> loosely form the imperfect shape of a bird based on <image>. They move to the music from <audio>…").

**Guia de prompt oficial (https://deepmind.google/models/gemini-omni/prompt-guide/):**
- Elementos: enquadramento e movimento de câmera, estilo, iluminação, local, ação. "Quanto mais detalhe, mais controle", mas o Omni tem world understanding: não precisa ser tão prescritivo quanto no Veo.
- Edição iterativa por conversa: peça só a mudança (ex.: "Change the butterfly to a bee."); o Omni preserva o restante.
- Câmera: "one continuous shot"/"oner"; "static", "locked off", "fixed"; "push in", "punch in", "dolly zoom"; "natural smartphone zoom", "film camera", "webcam style".
- Texto: renderiza tipografia, posição, animação sincronizados ("word by word, one word on the screen at a time…").
- Consistência: adicione uma referência (real ou gerada no Nano Banana); extensão de cena em blocos de 10 s, até 40 s (o guia cita "Omni 1.1").
- **Seção oficial "Specify first and last frames":** serve para órbitas complexas, zoom transitions e loops. "Defina claramente o que há no frame inicial, especifique o movimento de câmera ou caminho de transição exato entre eles, e declare precisamente o que o frame final deve revelar."
- **Exemplo oficial verbatim:** "A close-up low-angle shot of a stylish drummer in a beige suit playing a red drum kit in a grand hall transitions as the camera whip-pans to the side, revealing an older saxophonist playing alongside a ballet dancer spinning in a white outfit under soft purple stage lights. One continuous shot, no jump cuts."
- Outros exemplos oficiais: "Edit this keeping everything the same. Add animated motion effects coming out of the skateboard."; "Change the camera angle, a close-up on his shoes, quickly tilting up to medium shot, then widening."; "Show me in this story. Follow the story exactly in order starting top left. Entire story in 10 seconds. Cinematic".

**Limitações:** o guia/card oficiais lidos não listam falhas de morphing/identidade/texto. Fonte secundária (EvoLink) diz que a demo oficial first->last tem inconsistências visíveis e que pedidos sutis de edição às vezes não surtem efeito. O model card avisa que a edição pode alterar a fala de pessoas (trecho final do card cortado na minha leitura; confirmar). Fixes (reduzir referências, negativos, "keep everything else the same") vêm de fonte secundária.

## 2. ByteDance Seedance 2.0

**Disponibilidade e IDs (oficial BytePlus):** `dreamina-seedance-2-0-260128`, `-fast-260128`, `-mini-260615` na ModelArk (https://docs.byteplus.com/docs/en/modelark/seedance-2-0.md). Existe linha 2.5 separada (`dreamina-seedance-2-5-260628`, 30 s, mais referências): https://docs.byteplus.com/docs/en/modelark/seedance-2-5.md — não aplicar os números dela ao 2.0. Também Dreamina/Jimeng (apps), fal e Replicate (Replicate: não verificado).

**Parâmetros 2.0 (oficial):**
- Duração 4–15 s ou `-1` (modelo decide). Resolução: 480p, 720p, 1080p, 4k (4k só no 2.0 padrão; fast e mini não têm 1080p; mini/fast só 480/720). Ratios: 21:9, 16:9, 4:3, 1:1, 3:4, 9:16. Áudio: `generate_audio: true`. `seed` (ex.: 11) e `camera_fixed` aparecem na doc geral; se `camera_fixed` vale para a série 2.0: não verificado. Fonte: https://docs.byteplus.com/docs/en/modelark/seedance-2-0.md e https://docs.byteplus.com/docs/en/modelark/video-generation-tutorial.md
- Referências no modo multimodal: 0–9 imagens, 0–3 vídeos, 0–3 áudios; "text + audio" e "só áudio" não são suportados. Rostos humanos reais não podem ser enviados diretamente (usar personagens digitais pré-prontos ou assets autorizados). Fonte: seedance-2-0.md acima.
- **First/last frame (API ModelArk, exemplo oficial do tutorial):** array `content` com um item `text` (prompt), um `image_url` com `"role": "first_frame"` e outro com `"role": "last_frame"`; parâmetros `generate_audio`, `ratio`, `duration`, `watermark`. Exemplo oficial: "The girl in the frame says “Cheese” to the camera, with a 360-degree orbiting camera shot". Para a 2.5, `ratio` deve ser `adaptive`; para a 2.0 essa exigência não foi confirmada. Fonte: video-generation-tutorial.md.
- **fal.ai (oficial, image-to-video):** `prompt`, `image_url` (primeiro frame), `end_image_url` (último frame, opcional), `resolution` (480p/720p default/1080p/4k), `duration` ("auto" ou 4–15), `aspect_ratio` (auto, 21:9…9:16), `generate_audio` (default true, mesmo custo), `bitrate_mode`, `codec`; a saída devolve `seed`. https://fal.ai/models/bytedance/seedance-2.0/image-to-video/llms.txt
- **fal.ai reference-to-video:** `image_urls` (até 9, referenciar como @Image1…), vídeos (@Video1, até 3, 2–15 s no total), áudios (@Audio1, até 3, ≤15 s), máx. 12 arquivos, áudio exige ≥1 imagem ou vídeo. https://fal.ai/models/bytedance/seedance-2.0/reference-to-video/llms.txt

**Sintaxe de referência no prompt (correção):** a doc oficial BytePlus usa "asset type + número" no texto: "Image 1", "Video 1", "Audio 1" (a contagem segue a ordem no array `content` por tipo), com exemplos que também usam `@Image 1`/`[Image 1]`. Asset ID não pode ser usado no prompt. Na fal, a sintaxe é `@Image1`. Em first/last frame via API o papel vem do `role`, não do prompt. Fonte: seedance-2-0.md e seedance-2-0-prompt-guide.md.

**Guia de prompt oficial (https://docs.byteplus.com/docs/en/modelark/seedance-2-0-prompt-guide.md):**
- Fórmula avançada: sujeito preciso + detalhes de ação + cena/ambiente + luz e tom de cor + movimento de câmera + estilo visual + qualidade de imagem + restrições.
- Estruture como storyboard "Shot 1 / Shot 2 / Shot 3" (câmera, ação/expressão, posição espacial, áudio). **Aviso oficial:** timing preciso (ex.: "0–3 s") é instável e forçar duração pode gerar resultado anormal. Isto corrige a recomendação de segmentos por tempo do template anterior.
- Ações: específicas por parte do corpo, com amplitude/velocidade/força; preferir movimentos lentos, suaves e contínuos; evitar sprints, saltos grandes e rolamentos violentos; descrever a transição inercial entre ações; externalizar emoções em detalhes físicos.
- Câmera: terminologia padrão ("medium shot, close-up, wide shot, slow push-in, smooth lateral tracking, fixed shot"). **Especifique só 1 tipo de movimento de câmera por plano**; push+pull+pan juntos aumentam a instabilidade.
- Restrições: "keep it subtitle-free / avoid generating any text or subtitles", "do not generate a logo", "do not generate a watermark"; nos exemplos: "face remains stable without deformation; movements natural and smooth, no stutter or flicker".
- Símbolos: música `( )`, efeito sonoro `< >`, diálogo `{ }` (marcar idioma se não for CN/EN), legendas `[ ]`. Evitar misturar idiomas no diálogo.
- Assets: configuração recomendada 4–5 assets; não usar o limite máximo (conflito de estilo, sujeito borrado). Rosto: ID drift/troca de rosto se a referência for imagem mista ou com rosto pequeno; solução oficial: enviar close-up de rosto separado, sem outros elementos.
- Texto na tela: suportado (slogans, legendas); preferir caracteres comuns.
- Skill oficial de otimização de prompt da ModelArk: `sd2-pe` (catálogo de Skills da documentação, mencionada em seedance-2-0.md).

**Exemplos oficiais:** o prompt "Use the first-person POV framing from Video 1 throughout, and use Audio 1 as the background music throughout. First-person POV fruit tea promotional ad… opening frame is Image 1…" (seedance-2-0.md); os dois casos do prompt guide (dormitório e penhasco) com `Shot 1/2/3` e frase final de estilo e restrição.

**Falhas e fixes:** morph/identidade -> imagem de rosto isolada, descrições de 2–3 traços estáveis, menos assets (guia oficial). Logo/texto indesejado -> restrições explícitas (guia oficial). Instabilidade de câmera -> uma única câmera por plano (guia oficial). Fixes específicos de first/last (carrier, dois passes, "continuous transition", "último frame é o alvo") vêm do repo comunitário https://github.com/Emily2040/seedance-2.0/blob/main/references/first-last-frame-guide.md e são **não oficiais**.

## 3. Boas práticas gerais para first-last-frame
- (Oficial Omni) Defina o que está no frame inicial, o caminho exato de câmera/transição e o que o frame final revela; peça "one continuous shot, no jump cuts".
- (Oficial Seedance) Um movimento de câmera por plano; ações lentas e contínuas; especifique transições de inércia entre ações; ancore o sujeito com 2–3 traços estáveis; adicione restrições (sem legenda/logo/marca d'água; rosto estável).
- (Comunitário/síntese, não oficial) O prompt descreve movimento e transição, não re-descreve as imagens; frames com mesma razão, lente, escala e iluminação compatíveis; duração proporcional à distância entre frames; nomear um elemento "carrier" que persiste; iterar mudando uma variável por vez.
- Negativos: Seedance usa restrições em linguagem natural (oficial); campo `negative_prompt` não aparece nas docs lidas.

## 4. Repositórios e skills (GitHub search, 2026-11-15)
| Repo | Conteúdo | Cobre |
|---|---|---|
| https://github.com/dexhunter/seedance2-skill (4,5k★) | SKILL.md: limites, @, estrutura, templates (baseado no manual ByteDance) | Seedance 2.0 |
| https://github.com/Emily2040/seedance-2.0 | Skill OS (~28 sub-skills), guia first/last, api-status | Seedance 2.0 |
| https://github.com/songguoxs/seedance-prompt-skill | Skill de prompts (zh) | Seedance 2.0 |
| https://github.com/LearnPrompt/awesome-seedance ; https://github.com/ZeroLu/awesome-seedance ; https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts | Bibliotecas de prompts/skills | Seedance 2.0/2.5 |
| https://github.com/Evolink-AI/awesome-gemini-omni-1.2-flash-API-guide-and-prompt | Guia de API, limites, prompts | Omni 1.2 Flash |
| https://github.com/cnemri/awesome-gemini-omni | Links oficiais (prompt guide, model card, Flow) | Gemini Omni |
| https://github.com/AtlasCloudAI/awesome-gemini-omni-prompts | Prompts Omni diários | Gemini Omni |
| https://github.com/Rylaispirit/cinematic-video-prompt-skill | Skill: 700+ termos de câmera/luz | Veo 3, Kling, Sora, Runway (Omni/Seedance não verificado) |
| https://github.com/jnMetaCode/ai-shortfilm-prompts | Skill idéia->prompt, 21 gêneros | Sora, Kling, Veo, Seedance |
| https://github.com/wuwangzhang1216/DirectorSKILL | Skill de shot list e prompts de keyframe | multi-modelo (não verificado) |
| https://github.com/ai-boost/awesome-image-video-prompts ; https://github.com/geekjourneyx/awesome-ai-video-prompts | Listas gerais | multi-modelo |
| https://github.com/OSideMedia/higgsfield-ai-prompt-skill ; https://github.com/AKCodez/higgsfield-claude-skills | Skills Claude para Higgsfield | Seedance 2.0/2.5 |
Oficial: skill `sd2-pe` na documentação ModelArk (Seedance 2.0).

## 5. Templates prontos

### Gemini Omni 1.2 Flash (start + end frame, 3–10 s)
Base: seção oficial "Specify first and last frames" + elementos do prompt guide. Na API/UI, envie imagem 1 como primeiro frame e imagem 2 como último (sintaxe exata na Gemini API: não verificado).
```
[Duração 8 s, 16:9, áudio nativo]
Plano inicial: [descreva o que está no primeiro frame em 1 frase: enquadramento, sujeito, luz].
Transição: [movimento de câmera ou caminho exato, ex.: "the camera whip-pans to the side" / "slow push in" / "orbits 180 degrees"].
Plano final revela: [o que o último frame mostra, em 1 frase].
Ação: [UM movimento físico do sujeito].
Luz e estilo: [fonte de luz, ex.: soft purple stage lights; cinematic, shallow depth of field].
Áudio: [ambiente, música, diálogo entre aspas, ou silêncio].
One continuous shot, no jump cuts. Keep everything else the same; no new text on screen.
```

### Seedance 2.0 — via API ModelArk (first/last frame)
`content`: [{type:text}, {image_url, role:"first_frame"}, {image_url, role:"last_frame"}], `generate_audio:true`, `duration` 4–15 (ou -1), `ratio` conforme necessário (para 2.5 é obrigatório `adaptive`; para 2.0 a confirmar). Na fal: `image_url` + `end_image_url`.
```
[Prompt de texto]
Shot 1: [Câmera: UM movimento, ex. slow push-in / fixed shot], [Sujeito: 2–3 traços estáveis] [ação lenta e contínua, com parte do corpo, velocidade e amplitude] from [estado do primeiro frame] to [estado do último frame], using the inertia of [movimento anterior] to transition naturally; [posição/espaço].
Sound: (música ambiente suave) <som de efeito> {diálogo, se houver}.
Lighting and style: [fonte de luz e tom de cor], HD, rich details, cinematic texture.
Constraints: the character's face and body proportions stay stable without deformation; movements natural and smooth with no stutter or flicker; avoid generating any text or subtitles; do not generate a logo; do not generate a watermark.
```
Não usar marcações de tempo rígidas (0–3 s) como regra: o guia oficial diz que são instáveis. Se usar referências multimodais em vez de first/last, mencione "Image 1" etc. com o papel de cada asset (e lembre que first/last e omni reference são modos distintos na API).

## Verificação oficial (2026-11-15)
**Correções em relação à versão anterior:**
1. Sintaxe de referência: a doc BytePlus usa "Image 1 / Video 1 / Audio 1" (e `@Image 1` nos exemplos); `@Image1` sem espaço é a convenção da fal. First/last frame na API é por `role` (`first_frame`/`last_frame`), não por texto.
2. Prompts com marcações de tempo (0–3 s…): o guia oficial os considera instáveis; removido do template Seedance.
3. Seedance 2.0 agora lista 1080p e 4k (4k só no 2.0 padrão), ratios completos e `duration` 4–15 ou -1; antes só 480/720 nativo (secundário). Áudio default da fal: ligado (confirmado). Seed devolvido pela fal na saída (confirmado).
4. A afirmação secundária "`camera_fixed` não suportado no 2.0" não foi confirmada nem refutada: marcada como não verificada.
5. Omni 1.2 Flash: família, data (5/11/2026), canais (incl. YouTube, Workspace, Gemini Enterprise) e entradas incluindo áudio confirmados no model card oficial. A afirmação secundária "sem áudio como entrada" **conflita** com o model card (que lista áudio como entrada) e o guia oficial (exemplo com `<audio>`); corrigida.
6. Existe seção oficial de first/last frame no guia do Omni, com exemplo verbatim, incorporada ao template.
7. O limite "3–10 s com first+last" do Omni e as demais cifras de API seguem apenas em fonte secundária.

**Ainda não verificado (bloqueado):** docs da Gemini API (aistudio.google.com/docs/omni) e Vertex AI: sintaxe de first/last frame, seed, limites de referência/duração/resolução e model ID oficiais; texto completo das limitações no model card do Omni Flash; parâmetros do first/last frame da Seedance 2.0 além do exemplo do tutorial (`ratio` obrigatório?), `camera_fixed` no 2.0; Replicate. Arquivos baixados: pasta scratchpad/docs da sessão.
