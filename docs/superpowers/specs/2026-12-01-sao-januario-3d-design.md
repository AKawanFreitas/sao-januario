# São Januário 3D: escolha o lugar e veja a vista

Desenho do projeto, 2026-12-01. Status: **aprovado** em 2026-12-01.

Itens marcados com **(proposta)** foram preenchidos por mim e podem ser mudados.

## Intenção

Recriar o estádio de São Januário atual em 3D, separado em setores, para o torcedor
escolher um assento e ver como fica a vista dele assistindo ao jogo.

## Objetivos

- Estádio atual reconhecível, separado em setores. Os nomes de partida são os usados na
  venda de ingressos: Arquibancada, VIP, Social e Visitante.
- O torcedor escolhe setor e lugar e vê o campo em primeira pessoa, podendo olhar ao redor.
- **(proposta)** A vista respeita altura, distância, ângulo e obstáculos (pilares,
  alambrado, cobertura).
- **(proposta)** Funciona no navegador do celular e do computador, em português.

## Fora do escopo (proposta)

- Venda de ingressos, disponibilidade em tempo real, preços, login ou servidor.
- O projeto de reforma do estádio.
- Partida animada: haverá 22 jogadores e a bola parados, para dar noção de escala.
- Integração com sistemas do clube.

**(proposta) O que seria um fracasso:** uma vista bonita, mas enganosa, em que a pessoa
conclui que enxerga bem de um lugar onde na realidade há um pilar ou uma grade na frente.

## Público (proposta)

Demonstração não oficial. O site diz que não é do clube e que a vista é aproximada.
Se virar produto, convém tratar com o clube o uso do nome e do escudo.

## Restrições

- Não achei plantas nem medidas dos setores. A geometria será estimada por imagens de
  satélite, contorno do OpenStreetMap e fotos, e conferida por quem conhece o estádio.
- Não achei mapa com a posição de cada setor. Ela precisa ser confirmada antes de modelar.
- Capacidade oficial de referência: cerca de 22 mil. O modelo não precisa bater lugar a lugar.
- A máquina tem vídeo integrado Intel e não encontrei o Blender instalado. Instalar
  exige um download, que será pedido antes.
- O repositório está vazio.

## Abordagens consideradas

| Abordagem | A favor | Contra |
|---|---|---|
| A. Gerado no navegador por código (Three.js) | posição exata de cada lugar, leve | visual de maquete |
| **B. Modelado no Blender e carregado no site** | mais fidelidade e detalhe | mais pesado e trabalhoso; assentos mapeados à parte |
| C. Fotos 360° | vista real | exige acesso ao estádio e só cobre pontos fotografados |

**Escolhida: B**, por decisão do dono do projeto. Eu havia recomendado A.

## Como será construído (proposta)

**Blender por script.** O modelo é gerado por scripts Python rodados no Blender, não
esculpido à mão. Assim é reproduzível e uma correção de setor é uma mudança de medida.
O arquivo `.blend` pode ser aberto para olhar, mas edições manuais nele são
sobrescritas na próxima geração.

**Uma fonte de dados.** Um arquivo de setores (posição, número de fileiras, altura e
profundidade do degrau, espaçamento, obstáculos) alimenta duas saídas na mesma execução:

1. `stadium.glb`: estrutura (degraus, muros, cobertura, pilares, grades, fachada, campo).
2. `seats.json`: cada lugar com setor, fileira, número e posição 3D.

Isso evita que o mapa de assentos fique diferente do modelo.

**Site.** Vite, TypeScript e Three.js, sem servidor. As cadeiras são desenhadas no
navegador a partir de `seats.json`, repetindo uma mesma forma, para não pesar o modelo.

### Telas

    1. Estádio inteiro          2. Setor                 3. Vista do lugar
    +------------------+        +------------------+     +------------------+
    |   ____________   |        | Social           |     |   (campo em 1ª   |
    |  | [ campo ]  |  |  --->  | o o o o o o o    | --> |    pessoa,       |
    |  |____________|  |        | o o X o o o o    |     |    arraste para  |
    | toque num setor  |        | toque num lugar  |     |    olhar)        |
    +------------------+        +------------------+     | Social F3 L12    |
                                                         +------------------+

- A numeração de fileira e lugar é nossa, não a do ingresso real.
- Onde não há cadeira (degrau de concreto), escolhe-se um ponto da arquibancada.
- Altura dos olhos: 1,20 m acima do degrau se há cadeira, 1,65 m se for em pé.
- Campo de 105 x 68 m como valor inicial, a confirmar.

## Etapas de entrega

1. Campo, um setor completo (Social) e a vista a partir de um lugar. Serve para validar
   a aparência e o desempenho antes de modelar o resto.
2. Os demais setores.
3. Fachada histórica e outros detalhes de reconhecimento. Cobertura, pilares e grades
   que atrapalham a vista entram junto com o setor, nas etapas 1 e 2.

## Como saber se está certo

- Testes automáticos: cada lugar pertence a um setor, está sobre o degrau e não há
  dois lugares na mesma posição.
- Vistas de pontos escolhidos comparadas com fotos reais, aprovadas pelo dono do projeto.
- Meta de pelo menos 30 quadros por segundo num celular intermediário.

## Fica a critério de quem constrói

Texturas, cores, aparência dos botões, organização do código e nível de detalhe que não
afete a vista nem o desempenho.
