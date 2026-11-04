# assets/keyframes

Quadros parados que ligam os trechos de vídeo. Servem de pôster, de fallback (movimento reduzido / sem JS) e de base do modo placeholder.

## A verdade são os vídeos

O keyframe de cada seção é o **último quadro do trecho que chega nela**, extraído do vídeo. Esses quadros ficam em `from-video/` (1920×1080, gerados pelo pipeline; não editar à mão):

- `L0-inicio.png`: primeiro quadro do loop do hero (3 andorinhas sobre as nuvens). Pôster do hero e base da máscara do "ROV".
- `S1-fim.png`: fim do mergulho, a andorinha guia dentro de um buraco nas nuvens.
- `S1b-fim.png`: andorinha abaixo das nuvens, campos e cidade ao fundo.
- `S2-fim.png`: andorinha pousada no fio (chegada na seção 2).
- `L2-inicio.png`: primeiro quadro do loop do fio. Pôster do L2.
- `S3-fim.png`: voo rasante sobre o campo (chegada na seção 3A).
- `S4-fim.png`: 4 andorinhas voando juntas sobre as colinas (chegada na seção 3B).

## Referência antiga

- `K0.png`: hero com céu mais claro que o vídeo. Só é usado se faltar o `L0-hero-loop.mp4`.
- `K1.png`: mergulho vertical em nuvem branca. Não corresponde ao fim do `S1.mp4`; só é usado se faltar o vídeo.
- `K2.png` … `K9.png`, `F.png`: não existem e não são mais necessários para os trechos que já têm vídeo.

Nenhuma imagem aqui tem texto. Não editar, não recortar, não apagar.
