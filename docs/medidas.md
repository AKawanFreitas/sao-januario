# Medidas usadas

## Do OpenStreetMap (consulta de 2026-12-01)
© colaboradores do OpenStreetMap, licença ODbL. É um mapa colaborativo, não uma medição.

- Campo: 104 x 68 m (`way/353439812`).
- Social no lado oeste, curva ao norte, lado sul aberto.
- Linha da frente das três arquibancadas (`front`): contorno interno de `way/353439803`,
  simplificado (saliências dos acessos removidas).
- Bloco da sede atrás da Social: entre a arquibancada e o contorno externo.

## Das imagens enviadas pelo dono do projeto (só referência, não estão no repositório)
- Social: nove blocos alternando cruz vermelha e retângulo preto; marquise com nervuras por
  cima e colunas ao fundo.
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

## Camarotes, gramado, jogadores e bancos
- Camarotes no alto da curva (norte), de 0 a 108 m da linha da frente, conforme um mapa de
  setores mostrado pelo dono do projeto. Altura e arcada estimadas por fotos.
- Esse mapa também indica: área de sócios a oeste (com tribuna de honra ao centro), área VIP
  no trecho noroeste da curva, torcida visitante no sul do lado leste e imprensa no meio do
  lado leste. **Essa divisão ainda não foi aplicada aos setores do site.**
- Gramado (faixas e desgaste), jogadores, redes e bancos são ilustrativos.
- Uma foto de dentro da Social mostra colunas da marquise **à frente das fileiras de cima**.
  O modelo ainda não tem essas colunas: a vista desses lugares está otimista.

## Chutes
| Valor | Social | Curva | Leste |
|---|---|---|---|
| fileiras (`rows`) | 18 | 24 | 22 |
| degrau (m) | 0,8 x 0,4 | 0,8 x 0,4 | 0,8 x 0,4 |
| altura da 1ª fileira (m) | 1,5 | 2,0 | 2,0 |
| com cadeira (`seated`) | sim | não | não |
| espaço por lugar (m) | 0,5 | 0,6 | 0,6 |
| corredores a cada (m) | 12,6 | nenhum | nenhum |
| grade: distância / altura (m) | 2,5 / 2,2 | 2,0 / 2,2 | 2,0 / 2,2 |

Também são chutes: marquise (11,5 m de altura, 9 m de fundo), vãos, cabines, fachada, placar e mastro.

Os nomes "Arquibancada (curva)" e "Arquibancada Leste" são provisórios: não sei onde ficam
os setores VIP e Visitante.

Para corrigir: edite `data/stadium.json`, gere o modelo de novo e atualize esta página.
