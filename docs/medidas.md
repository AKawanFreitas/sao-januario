# Medidas usadas

## Do OpenStreetMap (consulta de 2026-12-01)
© colaboradores do OpenStreetMap, licença ODbL. É um mapa colaborativo, não uma medição.

- Campo: 104 x 68 m (`way/353439812`).
- Social no lado oeste, curva ao norte, lado sul aberto.
- Linha da frente das três arquibancadas (`front`): contorno interno de `way/353439803`,
  simplificado (saliências dos acessos removidas).
- Bloco da sede atrás da Social: entre a arquibancada e o contorno externo.

## Das imagens enviadas pelo dono do projeto (só referência, não estão no repositório)
- Social: oito blocos na frente, do sul para o norte (cruz, C, cruz, R, V, cruz, G, cruz), com as iniciais
  do clube em preto sobre branco e a cruz vermelha em fundo preto; parte de cima escura com faixas
  brancas (foto de dentro do estádio, mostrada pelo dono do projeto). No centro, entre o R e o V, fica a boca do túnel
  (4,6 m de largura e três fileiras de altura, tamanho estimado) com o corredor com escada subindo até
  a Tribuna. A divisão entre as partes de baixo e de cima (fileira 9) e o tamanho das letras são
  estimativas. Marquise com nervuras por
  cima e colunas.
- Curva: cruz sobre faixa branca em diagonal, preto a oeste, vão sob a cruz, cobertura no nordeste.
- Leste: "VASCO" em branco, trecho branco junto à curva e cabines no alto.
- Placar e mastro no lado sul, bancos de reservas no leste, pináculos na sede.
- Posições e tamanhos desses elementos foram estimados a olho pela foto.

## Fachada
Modelada em `model/facade.py` a partir de fotos mostradas pelo dono do projeto (não estão no
repositório). As proporções do corpo central vêm da foto de uma maquete, e a largura de 28 m
é um chute que define a escala. O comprimento das alas segue o bloco do mapa (114 m). Há
fonte que cita 274 m de fachada, o que não foi conferido. O painel de azulejos é um desenho
abstrato e não há escudo do clube.

## Bandeiras e brasão (intro e fachada 3D)
A intro desenha as bandeiras do Brasil, de Portugal e a do clube, estilizadas à mão a partir de uma foto da
fachada mostrada pelo dono do projeto; a bandeira do clube é marca dele, então, se o site for publicado ou
usado comercialmente, convém tratar o uso com o Vasco. O brasão do clube **não está** na fachada: foi
desenhado, o dono do projeto não gostou do resultado e ele foi retirado. O painel de azulejos tem só um
medalhão.

## Camarotes, gramado, jogadores e bancos
- Camarotes no alto da curva (norte), de 0 a 108 m da linha da frente, conforme um mapa de
  setores mostrado pelo dono do projeto. Altura e arcada estimadas por fotos.

## Setores e colunas
Divisão tirada de um mapa de setores mostrado pelo dono do projeto (não conferida com o clube):

| Setor | Onde | Medida usada (chute) |
|---|---|---|
| Social (sócios) | oeste | toda a Social, menos a tribuna |
| Tribuna de Honra | centro da Social, no alto | 52 a 61,5 m, fileiras 13 a 16 (76 lugares) |
| VIP | início da curva, a noroeste | primeiros 34 m da frente da curva |
| Arquibancada | resto da curva e leste | |
| Visitante | ponta sul do leste | do metro 79 ao fim |

A área de imprensa do mapa são as cabines; não tem lugares à venda no site.

Colunas da marquise da Social: vistas numa foto de dentro do setor, **à frente das fileiras
de cima**. A posição (fileira 12), o espaçamento (11,35 m) e a espessura (45 cm) são chutes.
Os lugares ocupados por uma coluna foram retirados.

## Camarotes por dentro
São 45 camarotes de 4 lugares (180 ao todo), cada um com 2,4 m medidos na frente da curva e
3 m de fundo, piso 10 cm acima da última fileira e olhos a 1,45 m. Quantidade, tamanho,
altura e mobília são chutes. Nos primeiros camarotes, junto à Social, a marquise dela tapa
parte da vista no modelo; falta saber se é assim no estádio.

## Chutes
| Valor | Social | Curva | Leste |
|---|---|---|---|
| fileiras (`rows`) | 18 | 24 | 22 |
| degrau (m) | 0,8 x 0,4 | 0,8 x 0,4 | 0,8 x 0,4 |
| altura da 1ª fileira (m) | 1,5 | 2,0 | 2,0 |
| com cadeira (`seated`) | sim | não | não |
| espaço por lugar (m) | 0,5 | 0,6 | 0,6 |
| corredores a cada (m) | 14,2 (8 blocos) | nenhum | nenhum |
| grade: distância / altura (m) | 2,5 / 2,2 | 2,0 / 2,2 | 2,0 / 2,2 |

Também são chutes: marquise (11,5 m de altura, 9 m de fundo), vãos, cabines, fachada, placar e mastro.

Para corrigir: edite `data/stadium.json`, gere o modelo de novo e atualize esta página.
