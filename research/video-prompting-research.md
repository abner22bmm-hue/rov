# Pesquisa: prompts de vídeo por keyframes (primeiro + último frame) — Gemini Omni 1.2 Flash e Seedance 2.0

Data: 2026-11-15. **Limitação de ambiente:** a sandbox só alcançou github.com / raw.githubusercontent.com. Os domínios oficiais (ai.google.dev, deepmind.google, runware.ai, docs da BytePlus/Volcengine, fal.ai, replicate.com) NÃO resolveram (ENOTFOUND). Logo, nenhuma doc oficial foi lida diretamente; tudo veio de resumos de busca e de repositórios GitHub que citam as fontes oficiais. Onde só há fonte secundária, está marcado. Pendente: liberar ai.google.dev, deepmind.google, docs.byteplus.com, fal.ai na rede e reverificar.

## 1. Google — "Omni Flash 1.2"

**Nome oficial:** o nome correto é **Gemini Omni 1.2 Flash** (a ordem "Omni Flash 1.2" é só variante de agregadores). Família **Gemini Omni** (não Veo). Model ID: `gemini-omni-1.2-flash`. Lançado em 5/11/2026, GA logo depois.
- Fontes: resumo de busca (Android Authority, Heise, TheNextWeb, MarkTechPost) https://www.androidauthority.com/google-gemini-omni-1-2-flash-announced-3732209/ ; model card https://deepmind.google/models/model-cards/gemini-omni-1-2-flash/ (só vi o título/snippet; **conteúdo oficial não lido**).
- Disponibilidade: Gemini API (Google AI Studio), Vertex AI, e em rollout em Flow, Google Vids, Google Ads e app Gemini (Ultra) — via resumo de busca acima. Também via terceiros (EvoLink, Runware, Runway, Higgsfield etc.): https://github.com/Evolink-AI/awesome-gemini-omni-1.2-flash-API-guide-and-prompt
- Doc oficial Gemini API (versão 1.1, descreve interpolação first/last frame): https://ai.google.dev/gemini-api/docs/omni.md.txt (**só snippet de busca**). Guia de prompt oficial: https://deepmind.google/models/gemini-omni/prompt-guide/ (link listado em https://github.com/cnemri/awesome-gemini-omni; **não lido**).

**Parâmetros** (fonte: README EvoLink, secundária, "checado em 6/11/2026": https://github.com/Evolink-AI/awesome-gemini-omni-1.2-flash-API-guide-and-prompt):
- Entradas: texto, imagem, vídeo. Sem áudio como entrada / sem edição de som. Saída: vídeo com fala, música e SFX sincronizados (nativo).
- Duração: 3–15 s (passo de 1 s). Imagem->vídeo com 1 imagem (primeiro frame): 3–15 s; **com 2 imagens (primeiro + último frame): 3–10 s**.
- Resolução nativa 360p/720p; 1080p/4K são upscale. 24 fps; razões 16:9 e 9:16.
- Referências: até 10 imagens e 3 vídeos (Google Cloud/EvoLink); AI Studio até 6 imagens. Com >10 s, no máximo 1 vídeo de referência. Gemini app: até 5 imagens ("ingredients") (https://github.com/cnemri/awesome-gemini-omni).
- Sintaxe de referência em prompt: tags `<image>`, `<video>`, `<audio>` (EvoLink). Sintaxe @imageN: não verificado. Seed: não verificado. Sintaxe exata de first/last frame na API do Google: não verificado (a página EvoLink diz que não documenta parâmetro explícito; Runware: com 2 imagens, a 2ª vira last frame, e last frame sempre exige first — https://runware.ai/docs/models/google-gemini-omni-flash-1-1/guides/first-and-last-frame.md, só snippet).
- Preço: ~US$0,07/s em 720p na Gemini API (resumo de busca, TheNextWeb/MarkTechPost). SynthID em todas as saídas.

**Estrutura de prompt recomendada** (EvoLink, resumindo guia Google): combinar enquadramento/movimento de câmera, estilo, iluminação, local, ação. O modelo tem "world understanding" forte: intenção em linguagem natural vale mais que superdetalhar. Edição multi-turno: descreva só a mudança seguinte; use "Don't change anything else / Keep everything else the same". Se errar: reduzir referências e adicionar negativos. Texto em tela: adicionar instruções específicas contra corrupção.

**Transição entre frames:** nenhum guia oficial lido. Orientação geral (seção 3). Observação: a própria demo oficial first->last (ramen shop) tem inconsistências visíveis segundo EvoLink.

**Limitações:** nativo só 720p; sem áudio de entrada; edições sutis ("luz mais quente", "câmera mais rápida") às vezes não surtem efeito no app Gemini; o modelo pode alterar fala ao editar (model card, via busca). Texto/identidade: não verificado em fonte oficial.

**Exemplos reais (curtos, README EvoLink, não oficiais):** "Change the butterfly to a bee." / "Change the camera angle to be over the violinist's shoulder." / "Edit this keeping everything the same. Add animated motion effects coming out of the skateboard." / "A marble rolling fast on a chain reaction style track, continuous smooth shot".

## 2. ByteDance Seedance 2.0

Disponibilidade: Dreamina/Jimeng (app), Volcengine Ark (`doubao-seedance-2-0-260128`, `-fast-`, `-mini-260615`), BytePlus (`dreamina-seedance-2-0-mini-260615`), fal (endpoints t2v / i2v / r2v + `/fast`), Replicate (`bytedance/seedance-2.0`). Disponibilidade global/API ultramar "volátil" segundo https://github.com/Emily2040/seedance-2.0 (references/api-status.md, via raw). Docs oficiais ByteDance/BytePlus: **não lidas**. Existe também linha separada Seedance 2.5 (não aplicar estes números).

**Parâmetros** (api-status.md do repo Emily2040, que cita arXiv model card e doc Ark; secundário): duração 4–15 s (Ark aceita -1 = modelo escolhe; default 5); nativo 480p/720p (1080p só em algumas plataformas; fal standard 480/720/1080, fast até 720p); `camera_fixed` NÃO suportado na série 2.0; áudio nativo duplo canal (fal: `generate_audio` default ligado); seed = reprodutibilidade, não trava; razões na fal: 21:9, 16:9, 4:3, 1:1, 3:4, 9:16, auto. Rostos reais em upload podem ser bloqueados. https://raw.githubusercontent.com/Emily2040/seedance-2.0/main/references/api-status.md
- Referências: até 9 imagens (≤30 MB), 3 vídeos (mp4/mov, 2–15 s no total, ≤50 MB), 3 áudios (mp3/wav ≤15 s no total), máx. 12 arquivos; áudio exige ≥1 imagem ou vídeo. Fonte: https://raw.githubusercontent.com/dexhunter/seedance2-skill/main/SKILL.md (resume o manual da ByteDance).
- Sintaxe: `@Image1`, `@Video1`, `@Audio1`, sempre com o papel: "@Image1 as the first frame", "@Image2 as the last frame", "reference @Video1's camera movement", "BGM references @Audio1" (dexhunter). Espaço ("@Image 1") varia por interface (WaveSpeed, via busca).
- First/last frame via API: fal i2v `image_url` + `end_image_url`. Gateways: 1 imagem = first frame, 2 = first+last; se razões diferem, o first frame manda e o last é cortado (APIYI, via busca). Replicate: reference_images não combinam com first/last (via busca). Modos first/last e multimodal-reference são exclusivos em várias APIs.

**Estrutura de prompt:** sujeito/setup -> cena -> ação -> câmera -> timing -> transições/efeitos -> áudio -> estilo (dexhunter). Clipes >8–10 s: segmentos por tempo (0–3s, 3–6s…). Linha de "lock" no fim restaurando luz/posições, e linha final de som (Emily2040: https://github.com/Emily2040/seedance-2.0).

**Guia first/last frame (Emily2040, https://github.com/Emily2040/seedance-2.0/blob/main/references/first-last-frame-guide.md):** o prompt NÃO re-descreve as imagens; cobre só transição, câmera, continuidade de luz, áudio e o que deve ficar fixo. Receita: (1) declarar first/last; (2) o que preservar; (3) transição estado A->B; (4) um caminho de movimento físico; (5) uma câmera (ou travada); (6) luz e continuidade; (7) som; (8) restrições (sem texto novo, sem watermark, sem mudar identidade). Técnica do "carrier": nomear um elemento que persiste (logo, silhueta, fonte de luz, posição de câmera) para esconder artefatos; casos difíceis: dividir em dois passes A->meio->B e unir. Marcado pelo autor como "observado em campo, teste antes".

**Vocabulário** (dexhunter): câmera — push in, pull back, pan, tilt, track, orbit, one-take, dolly zoom, whip pan, crane, POV, bird's eye; planos — extreme close-up a wide/establishing; estilo — "cinematic quality, film grain, shallow depth of field", "2.35:1, 24fps", "cool-warm contrast". Luz: sem seção dedicada na fonte.

**Falhas e correções** (Emily2040 + dexhunter): sujeito morfa -> travar só âncoras de identidade e remover mudanças de estilo extras; logo/produto redesenhado -> câmera travada e dizer que só luz/clima muda; jump cut -> "continuous transition" + um caminho físico; caos de câmera -> travada ou um push-in lento; final não bate -> dizer que o last frame é o alvo final visual; instruções conflitantes ("static" + "orbit") evitar; muitas cenas em 4–5 s evitar; @ sem papel atribuído evitar. Texto legível/fala: não verificado.

**Exemplo oficial-derivado (dexhunter):** "Extend @Video1 by 10 seconds. 0–4s: Sunlight slides across a ceramic mug through window blinds. Steam curls upward slowly. 5–10s: Camera pushes in gently on the mug until the screen fades to black. Sound: soft morning ambience, light clink of a spoon."

## 3. Boas práticas gerais para first-last-frame
(Fontes: Emily2040 first-last-frame-guide acima; EvoLink; o restante é síntese minha, não verificado em doc oficial.)
1. Descreva movimento e transição, não os frames (as imagens já os definem).
2. Frames compatíveis: mesma razão de aspecto, mesmo sujeito/cenário/lente/escala; diferenças grandes geram morph ou corte.
3. Uma ação física e um movimento de câmera por plano; ou câmera travada.
4. Declare o que fica inalterado ("keep everything else the same", "no identity change").
5. Continuidade de luz explícita; nomeie um elemento "carrier".
6. Duração adequada à distância entre frames (Omni: 3–10 s com 2 frames; Seedance 4–15 s). Mais curto = menos tempo para alucinar.
7. Negativos: Omni aceita ("no text", reduzir referências, EvoLink); Seedance: usar restrições em linguagem natural no fim do prompt (sem campo negative_prompt documentado — não verificado).
8. Itere: mude uma variável por tentativa; fixe seed quando disponível (Seedance: ajuda, não trava).

## 4. Repositórios e skills (dados via GitHub search em 2026-11-15)
| Repo | Conteúdo | Cobre |
|---|---|---|
| https://github.com/dexhunter/seedance2-skill (4,5k★) | SKILL.md: limites, sintaxe @, estrutura, templates | Seedance 2.0 |
| https://github.com/Emily2040/seedance-2.0 | Skill OS (~28 sub-skills), guia first/last, api-status, validadores | Seedance 2.0 (e nota sobre 2.5) |
| https://github.com/songguoxs/seedance-prompt-skill (3k★) | Skill de prompts, em chinês | Seedance 2.0 |
| https://github.com/LearnPrompt/awesome-seedance | 840+ casos, 27 templates, 79 skills | Seedance 2.0/2.5 |
| https://github.com/ZeroLu/awesome-seedance ; https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts | 2000+ prompts, guias de API e consistência | Seedance 2.0 |
| https://github.com/Evolink-AI/awesome-gemini-omni-1.2-flash-API-guide-and-prompt | Guia de API, limites, prompts | Gemini Omni 1.2 Flash |
| https://github.com/cnemri/awesome-gemini-omni | Lista de links oficiais (prompt guide DeepMind, Flow, Veo guide) | Gemini Omni |
| https://github.com/AtlasCloudAI/awesome-gemini-omni-prompts | Prompts Omni diários | Gemini Omni |
| https://github.com/Rylaispirit/cinematic-video-prompt-skill | Skill: 700+ termos de câmera/luz/composição | Veo 3, Kling, Sora, Runway (Omni/Seedance: não verificado) |
| https://github.com/jnMetaCode/ai-shortfilm-prompts | Skill idéia->prompt, 21 gêneros | Sora, Kling, Veo, Seedance |
| https://github.com/wuwangzhang1216/DirectorSKILL | Skill de shot list e prompts de keyframe/vídeo | multi-modelo (não verificado quais) |
| https://github.com/ai-boost/awesome-image-video-prompts ; https://github.com/geekjourneyx/awesome-ai-video-prompts | Listas gerais de prompts/guias oficiais | multi-modelo |
| https://github.com/OSideMedia/higgsfield-ai-prompt-skill ; https://github.com/AKCodez/higgsfield-claude-skills | Skills Claude para Higgsfield | Seedance 2.0/2.5 |

## 5. Templates prontos

### Gemini Omni 1.2 Flash (start + end frame, 3–10 s, 16:9 ou 9:16)
(Estrutura Omni do EvoLink + receita first/last; sintaxe de passagem dos frames depende da plataforma — na API, envie imagem 1 = first, imagem 2 = last; não verificado.)
```
[Duração: 8 s. Razão: 16:9. Áudio nativo.]
Transição contínua do primeiro frame para o último frame, em um único plano.
Ação: [UM movimento físico, ex.: a mulher se levanta e caminha até a janela].
Câmera: [UMA move, ex.: dolly lento para frente / plano travado], enquadramento [plano médio].
Luz: [fonte e continuidade, ex.: luz natural de fim de tarde, estável, sem mudança brusca].
Estilo: [ex.: cinematográfico, 24 fps, profundidade de campo rasa].
Áudio: [ambiente, diálogo entre aspas, ou silêncio].
Mantenha inalterados: rosto, roupa, cenário, posição dos objetos. Não altere mais nada.
O último frame é o estado final alvo. Sem texto novo na tela, sem marca d'água, sem cortes.
```

### Seedance 2.0 (start + end frame, 4–15 s)
```
@Image1 as the first frame. @Image2 as the last frame.
Preserve: [sujeito, roupa, produto/logo, layout] exatamente como nas imagens.
Transition: continuous, single shot, from [estado A] to [estado B]; carrier element: [logo / silhueta / fonte de luz].
Motion: [um caminho físico, ex.: a mão levanta a xícara até o rosto].
Camera: [slow push-in OU locked shot], [medium shot].
0-3s: [início da ação]. 3-7s: [meio]. 7-10s: [chega ao estado do último frame].
Lighting: [fonte, continuidade, ex.: warm window light, constant].
Sound: [ambiente / SFX / diálogo "..." / no music].
Constraints: no new text, no watermark, no identity change, no object redesign; the last image is the final visual target.
```
Na API (fal i2v): enviar `image_url` (início) e `end_image_url` (fim); não misturar com reference-to-video.

## Fontes mais importantes
- https://www.androidauthority.com/google-gemini-omni-1-2-flash-announced-3732209/ (anúncio, via busca)
- https://deepmind.google/models/model-cards/gemini-omni-1-2-flash/ e https://deepmind.google/models/gemini-omni/prompt-guide/ (oficiais, NÃO lidos)
- https://ai.google.dev/gemini-api/docs/omni.md.txt (oficial, NÃO lido)
- https://github.com/Evolink-AI/awesome-gemini-omni-1.2-flash-API-guide-and-prompt
- https://github.com/Emily2040/seedance-2.0 (+ references/first-last-frame-guide.md, api-status.md)
- https://github.com/dexhunter/seedance2-skill
- https://github.com/cnemri/awesome-gemini-omni

## Verificação oficial (2026-11-15)
**Resultado: não foi possível verificar contra as docs oficiais.** Após a liberação anunciada, ai.google.dev, deepmind.google, docs.byteplus.com e fal.ai continuaram sem resolver DNS (ENOTFOUND) nesta sandbox, inclusive em segunda tentativa. Nenhum fato acima foi alterado ou promovido a "confirmado"; todas as marcações "não verificado" e citações secundárias permanecem.

Único dado novo (via resultado de busca, não leitura direta): a página oficial BytePlus ModelArk https://docs.byteplus.com/docs/en/modelark/seedance-2-5.md (é do **Seedance 2.5**, não 2.0) indica que, na API, os papéis das imagens vão no array `content` com role `first_frame` / `last_frame`, e que `ratio` deve ser `adaptive` para manter a razão do primeiro frame. Isso é consistente com o exemplo do gateway APIYI para 2.0 (roles `first_frame`, `last_frame`, `reference_image`), mas a página oficial de 2.0 (ModelArk "Create video generation task") não foi lida. Os templates não foram alterados: o da Seedance continua com `@Image1/@Image2` no prompt e, em API BytePlus, deve-se também enviar as imagens em `content` com os roles acima (a confirmar).

Ainda não verificado: sintaxe de first/last frame, seed, tags de referência e limites na Gemini API/Vertex; guia de prompt e model card oficiais do Gemini Omni 1.2 Flash; parâmetros oficiais BytePlus para Seedance 2.0; páginas de modelo da fal.
