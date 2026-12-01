# São Januário 3D

Escolha um lugar no estádio e veja a vista do campo. **Demonstração não oficial; a vista é
aproximada.** O contorno vem do OpenStreetMap (© colaboradores, ODbL); alturas e fileiras são
estimativas (veja `docs/medidas.md`).

Navegação: arraste para girar, role ou pince para aproximar, toque num setor e num lugar.
Na vista, arraste para olhar e use as setas para mudar de lugar.
O botão "Fachada" mostra a entrada histórica vista da rua.
O menu de setores fica sempre à mão. Para sair de um setor há o botão "Estádio" no cartão do topo, o "Sair do setor" ao lado da escolha do lugar e o toque no setor já ativo no menu; o voltar do navegador (ou Esc) também volta uma tela, e o endereço
de cada lugar pode ser compartilhado. No computador, passar o mouse mostra o lugar antes de clicar.

Ao abrir o site, uma intro monta a fachada com as cores dela (parede creme, molduras brancas e azulejos
azuis), com linhas entrando pelos dois lados; o fundo de cruzes páteas acende sob o mouse. A fachada leva as bandeiras (Brasil, Portugal e a do clube). Quem abre o endereço
de um lugar cai nele depois de entrar. Créditos: desenvolvido por Antonio Kawan; o contorno do estádio é © colaboradores do OpenStreetMap (ODbL), citado na tela de intro. Fontes: Yeseva One e Archivo (licença OFL), instaladas junto com o projeto.

## Publicação

O site é estático e é publicado no GitHub Pages a cada push na `main` (`.github/workflows/pages.yml`):
o fluxo roda os testes, constrói `web/` e publica o resultado. Endereço:
https://akawanfreitas.github.io/sao-januario/

## Rodar o site

    npm --prefix web install
    npm --prefix web run dev

`?fps` no fim do endereço mostra os quadros por segundo.

## Gerar o modelo de novo (depois de mudar `data/stadium.json`)

    blender --background --factory-startup --python-exit-code 1 --python model/build.py

## Testes

    python3 -m unittest discover -s model/tests -t .
    npm --prefix web test
    npm --prefix web run build
