# São Januário 3D, Etapa 1: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Campo, setor Social completo e a vista em primeira pessoa a partir de um lugar escolhido.

**Architecture:** `data/stadium.json` é a única fonte de medidas. Python puro calcula os lugares; um script Blender gera `stadium.glb` e `seats.json`. Um site estático carrega os dois e posiciona a câmera.

**Tech Stack:** Blender 4.3.2 (apt), Python 3 com `unittest`, Vite 8.4.0, TypeScript 7.0.2, Three.js 0.187.0, `@types/three` 0.187.0, Vitest 5.1.2.

**Spec:** `docs/superpowers/specs/2026-12-01-sao-januario-3d-design.md`

Etapas 2 (demais setores, incluindo curvas) e 3 (fachada) terão planos próprios depois da validação desta.

## Global Constraints

- Interface em português. Aviso sempre visível: `Demonstração não oficial. A vista é aproximada.`
- Sem servidor, venda, login ou preços. Sem escudo do clube.
- Campo 105 x 68 m. Olhos a 1,20 m acima do degrau com cadeira, 1,65 m em pé.
- 22 jogadores e a bola, parados.
- Meta: pelo menos 30 quadros por segundo em celular intermediário.
- Coordenadas em `seats.json`: metros, Y para cima, origem no centro do campo, X ao longo do comprimento, Z ao longo da largura. No Blender: `(x, y, z) = (X, -Z, Y)`, exportando com `export_yup=True`.
- Identificador do lugar: `social-F3-L12`. Rótulo: `Social F3 L12`.
- Medidas do estádio são estimativas até o dono do projeto confirmar.

## Review Focus

1. Pilar na frente do lugar: tem de aparecer na vista; nenhum lugar pode ficar dentro de um pilar (Tarefas 2, 3 e 5).
2. Medida inválida no JSON (fileiras 0, espaçamento negativo): erro que nomeia o campo (Tarefa 2).
3. `stadium.glb` ou `seats.json` não carrega: mensagem na tela, nunca tela preta (Tarefa 4).
4. Arrastar para olhar não pode virar a câmera de cabeça para baixo (Tarefa 5).
5. Arrastar não pode ser entendido como toque num lugar (Tarefa 5).

## Arquivos

- `data/stadium.json`: medidas.
- `model/seats.py`: validação e cálculo dos lugares, sem `bpy`.
- `model/build.py`: geometria Blender e exportação.
- `model/tests/`: testes Python.
- `web/src/seats.ts`: tipos e leitura dos dados. `web/src/view.ts`: câmera e gestos. `web/src/scene.ts`: Three.js. `web/src/main.ts`: telas.
- `web/public/`: saídas geradas (`stadium.glb`, `seats.json`).

---

### Task 1: Ferramentas e medidas do setor Social

**Files:** Create: `data/stadium.json`, `docs/medidas.md`, `.gitignore`

**Interfaces:**
- Produces: `data/stadium.json`:

```json
{
  "pitch": { "length": 105, "width": 68 },
  "sectors": [{
    "id": "social", "name": "Social", "side": "z-neg", "seated": true,
    "offset": 8.0, "length": 90.0, "rows": 18,
    "rowDepth": 0.8, "rowRise": 0.4, "baseHeight": 1.5, "seatSpacing": 0.5,
    "fence": { "distance": 3.0, "height": 2.2 },
    "roof": { "height": 12.0, "depth": 10.0 },
    "pillars": [ { "along": -30.0, "depth": 6.0, "size": 0.5 },
                 { "along": 0.0, "depth": 6.0, "size": 0.5 },
                 { "along": 30.0, "depth": 6.0, "size": 0.5 } ]
  }]
}
```

`offset` é a distância da linha lateral à frente da primeira fileira; `fence.distance`, da linha lateral à grade; `pillars[].depth`, da frente da primeira fileira ao pilar. Os números acima são **chutes iniciais**.

- [ ] **Step 1:** Pedir ao dono do projeto para instalar o Blender (exige senha, ele mesmo roda):

```bash
sudo apt install blender=4.3.2+dfsg-2 python3-numpy
```

Verificar: `blender --version` mostra `Blender 4.3.2`.

- [ ] **Step 2:** Perguntar ao dono do projeto onde fica o setor Social e pedir fotos ou mapa. Levantar o contorno no OpenStreetMap e em imagens de satélite.
- [ ] **Step 3:** Gravar `data/stadium.json` e registrar em `docs/medidas.md`, valor por valor, a origem: `confirmado`, `medido por satélite` ou `chute`. Confirmar se a Social tem cadeiras, pilares e grade, e ajustar `seated`, `pillars` e `fence`.
- [ ] **Step 4:** `.gitignore` com `node_modules/`, `dist/`, `__pycache__/`, `*.blend`, `*.blend1`.
- [ ] **Step 5:** Commit `chore: medidas iniciais do setor Social`.

### Task 2: Cálculo dos lugares

**Files:** Create: `model/__init__.py`, `model/seats.py`, `model/tests/__init__.py`, `model/tests/test_seats.py`

**Interfaces:**
- Consumes: formato de `data/stadium.json`.
- Produces: `validate(config: dict) -> None` (levanta `ValueError` com o nome do campo); `load_config(path: str) -> dict`; `build_seats(config: dict) -> list[dict]` com chaves `id, sector, row, number, x, y, z, eye`.

- [ ] **Step 1: Testes que falham**

```python
import copy, unittest
from model.seats import build_seats, validate

CFG = {"pitch": {"length": 105, "width": 68}, "sectors": [{
    "id": "social", "name": "Social", "side": "z-neg", "seated": True,
    "offset": 8.0, "length": 10.0, "rows": 3, "rowDepth": 0.8, "rowRise": 0.4,
    "baseHeight": 1.5, "seatSpacing": 0.5, "fence": {"distance": 3.0, "height": 2.2},
    "roof": {"height": 12.0, "depth": 10.0}, "pillars": []}]}

class SeatsTest(unittest.TestCase):
    def test_count_and_first_seat(self):
        seats = build_seats(CFG)
        self.assertEqual(len(seats), 60)
        s = seats[0]
        self.assertEqual(s["id"], "social-F1-L1")
        self.assertAlmostEqual(s["x"], -4.75)
        self.assertAlmostEqual(s["y"], 1.5)
        self.assertAlmostEqual(s["z"], -42.4)
        self.assertAlmostEqual(s["eye"], 2.7)

    def test_rows_rise_and_recede(self):
        a, b = build_seats(CFG)[0], build_seats(CFG)[20]
        self.assertAlmostEqual(b["y"] - a["y"], 0.4)
        self.assertAlmostEqual(a["z"] - b["z"], 0.8)

    def test_standing_eye_height(self):
        c = copy.deepcopy(CFG); c["sectors"][0]["seated"] = False
        s = build_seats(c)[0]
        self.assertAlmostEqual(s["eye"] - s["y"], 1.65)

    def test_unique_ids_and_positions(self):
        seats = build_seats(CFG)
        self.assertEqual(len({s["id"] for s in seats}), len(seats))
        self.assertEqual(len({(s["x"], s["y"], s["z"]) for s in seats}), len(seats))

    def test_no_seat_inside_pillar(self):
        c = copy.deepcopy(CFG)
        c["sectors"][0]["pillars"] = [{"along": 0.25, "depth": 1.2, "size": 0.5}]
        ids = {s["id"] for s in build_seats(c)}
        self.assertNotIn("social-F2-L11", ids)
        self.assertIn("social-F1-L11", ids)
        self.assertEqual(len(ids), 59)

    def test_invalid_values_name_the_field(self):
        for field, value in (("rows", 0), ("seatSpacing", -0.5)):
            c = copy.deepcopy(CFG); c["sectors"][0][field] = value
            with self.assertRaisesRegex(ValueError, field):
                validate(c)
```

- [ ] **Step 2:** `python3 -m unittest discover -s model/tests -t .` Esperado: FAIL (`No module named 'model.seats'`).
- [ ] **Step 3:** Implementar `validate`, `load_config`, `build_seats`. Por fileira `r` (1..rows): `count = floor(length / seatSpacing)`; `x = -count*seatSpacing/2 + (n-0.5)*seatSpacing`; `d = (r-0.5)*rowDepth`; `|z| = width/2 + offset + d` (negativo em `z-neg`, positivo em `z-pos`); `y = baseHeight + (r-1)*rowRise`. Remover lugar cujo centro cai no quadrado do pilar (`|x-along| <= size/2` e `|d-depth| <= size/2`), sem renumerar os demais.
- [ ] **Step 4:** Rodar de novo. Esperado: `OK`, 6 testes.
- [ ] **Step 5:** Commit `feat: calculo dos lugares`.

### Task 3: Modelo no Blender

**Files:** Create: `model/build.py`, `model/tests/test_build_output.py`; gera `web/public/stadium.glb`, `web/public/seats.json`

**Interfaces:**
- Consumes: `load_config`, `build_seats`.
- Produces: `seats.json` = `{"sectors":[{"id","name","seated"}], "seats":[...]}`. Objetos no `.glb`: `campo`, `linhas`, `gols`, `social_degraus`, `social_grade`, `social_cobertura`, `social_pilar_0..n`, `jogador_0..21`, `bola`. Cadeiras **não** vão no `.glb`.

- [ ] **Step 1:** Teste que lê o bloco JSON do `.glb` (stdlib `struct` e `json`) e verifica: todos os nomes acima presentes; arquivo menor que 5 MB; `len(seats.json["seats"]) == len(build_seats(config))`; o `translation` de cada `social_pilar_i` tem `x = along` e `z = -(width/2 + offset + depth)` (sinal positivo em `z-pos`), tolerância 0,1 m.
- [ ] **Step 2:** Rodar os testes. Esperado: FAIL (arquivos não existem).
- [ ] **Step 3:** Implementar `model/build.py`: limpar a cena; criar campo com linhas oficiais, gols, degraus, grade (barras verticais, para obstruir como a real), cobertura, pilares do chão à cobertura com a origem no próprio centro, jogadores de 1,80 m e bola; escrever `seats.json`; exportar o `.glb`. Inserir a raiz do repositório em `sys.path`.
- [ ] **Step 4:** `blender --background --factory-startup --python-exit-code 1 --python model/build.py` e depois os testes. Esperado: saída 0 e `OK`.
- [ ] **Step 5:** Commit `feat: modelo Blender do campo e setor Social`, incluindo as saídas geradas.

### Task 4: Site com o estádio e o carregamento

**Files:** Create: `web/package.json`, `web/tsconfig.json`, `web/index.html`, `web/src/seats.ts`, `web/src/scene.ts`, `web/src/main.ts`, `web/src/seats.test.ts`

**Interfaces:**
- Consumes: saídas da Tarefa 3.
- Produces: `type Seat = {id:string; sector:string; row:number; number:number; x:number; y:number; z:number; eye:number}`; `type SeatData = {sectors:{id:string; name:string; seated:boolean}[]; seats:Seat[]}`; `parseSeatData(raw: unknown): SeatData`; `seatLabel(data: SeatData, seat: Seat): string`; `createScene(canvas: HTMLCanvasElement, data: SeatData): Promise<{scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; seatsMesh: THREE.InstancedMesh; render(): void}>`, com `instanceId` igual ao índice em `data.seats`.

- [ ] **Step 1: Testes que falham**

```ts
const raw = { sectors:[{id:'social', name:'Social', seated:true}],
  seats:[{id:'social-F3-L12', sector:'social', row:3, number:12, x:0, y:2.3, z:-44, eye:3.5}] }
expect(parseSeatData(raw).seats).toHaveLength(1)
expect(() => parseSeatData({})).toThrow(/seats/)
expect(seatLabel(parseSeatData(raw), raw.seats[0])).toBe('Social F3 L12')
```

- [ ] **Step 2:** `cd web && npm install && npx vitest run`, com as versões exatas do cabeçalho. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Cadeiras como `InstancedMesh` quando `seated`; marcador plano no degrau quando não. Falha ao carregar mostra `Não foi possível carregar o estádio. Recarregue a página.` Aviso fixo na tela.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run build`. Esperado: tudo passa. No navegador: estádio visível; renomeando `seats.json` e depois `stadium.glb`, aparece a mensagem de erro.
- [ ] **Step 5:** Commit `feat: site carrega o estadio`.

### Task 5: Escolher o lugar e ver a vista

**Files:** Create: `web/src/view.ts`, `web/src/view.test.ts`; Modify: `web/src/main.ts`, `web/src/scene.ts`

**Interfaces:**
- Consumes: `Seat`, `createScene`, `seatLabel`.
- Produces: `eyePosition(seat: Seat): [number,number,number]` = `[x, eye, z]`; `type Look = {yaw:number; pitch:number}`; `initialLook(seat: Seat): Look` apontando para `(0,0,0)`, com direção `(-sin(yaw)*cos(pitch), sin(pitch), -cos(yaw)*cos(pitch))`; `drag(look: Look, dx: number, dy: number): Look` com 0,005 rad/px e `pitch` limitado a ±1,2; `isTap(dx: number, dy: number, ms: number): boolean` (deslocamento < 8 px e `ms < 400`).

- [ ] **Step 1: Testes que falham**

```ts
const seat = {id:'social-F1-L1', sector:'social', row:1, number:1, x:0, y:1.5, z:-42.4, eye:2.7}
expect(eyePosition(seat)).toEqual([0, 2.7, -42.4])
expect(Math.abs(initialLook(seat).yaw)).toBeCloseTo(Math.PI)
expect(initialLook(seat).pitch).toBeLessThan(0)
expect(drag({yaw:0, pitch:0}, 0, 100000).pitch).toBe(1.2)
expect(drag({yaw:0, pitch:0}, 0, -100000).pitch).toBe(-1.2)
expect(isTap(2, 2, 100)).toBe(true)
expect(isTap(30, 0, 100)).toBe(false)
expect(isTap(0, 0, 900)).toBe(false)
```

- [ ] **Step 2:** `npx vitest run`. Esperado: FAIL.
- [ ] **Step 3:** Implementar e ligar as três telas: estádio (toque no setor), setor (toque no lugar, por raycast), vista (arraste para olhar, rótulo do lugar, botão `Voltar`). Campo de visão vertical 60°, 75° em retrato. `?fps` na URL mostra os quadros por segundo.
- [ ] **Step 4:** Testes, `tsc` e build passam. No navegador, em largura de computador e de celular: percorrer as três telas e abrir um lugar logo atrás de um pilar, que tem de aparecer.
- [ ] **Step 5:** Commit `feat: escolha do lugar e vista`.

### Task 6: Validação com o dono do projeto

**Files:** Create: `README.md`, `docs/validacao.md`

- [ ] **Step 1:** `README.md` com os comandos para gerar o modelo, testar e rodar o site.
- [ ] **Step 2:** Capturar a vista de três lugares (primeira fileira, meio, atrás de pilar) e pedir comparação com fotos reais.
- [ ] **Step 3:** Pedir a medição com `?fps` num celular intermediário. Meta: 30 ou mais.
- [ ] **Step 4:** Registrar em `docs/validacao.md` o que foi aprovado, o que falta e o que não foi medido.
- [ ] **Step 5:** Commit `docs: validacao da etapa 1`.
