# Pontes Sem Gargalos (v0.2)

Aplicação web para consultar os pontos críticos de congestionamento nas pontes do Recife e as rotas alternativas cadastradas.

Projeto da disciplina **Fundamentos de Programação**, ADM Tech, CESAR School.

> **Atenção:** os dados usados no sistema são **simulados**, servem apenas como exemplo e **não são informações de trânsito em tempo real** (RN07).

## Como executar

Não é preciso instalar nada. Basta abrir o arquivo `index.html` em qualquer navegador (dois cliques no arquivo).

## Estrutura dos arquivos

```
index.html       estrutura da página (o que aparece na tela)
css/style.css    aparência (cores, tamanhos, layout)
js/dados.js      dados das pontes, pontos críticos e rotas (simulados)
js/app.js        lógica: monta a lista, mostra os detalhes e as rotas
js/animacoes.js  só visual: tráfego animado nas pontes e efeitos de movimento
```

## Como o código funciona

1. O `index.html` carrega primeiro o `dados.js`, depois o `app.js` e por último o `animacoes.js` (que só cuida do visual e não mexe nos dados).
2. O `dados.js` cria a constante `PONTES`, uma lista em que cada ponte tem seus pontos críticos, e cada ponto crítico tem suas rotas alternativas.
3. Quando a página abre, o `app.js` chama:
   - `mostrarNumerosGerais()`, que conta pontes, pontos e rotas e mostra os números no topo (com a animação de contagem feita por `animarNumero()`);
   - `mostrarListaPontes()`, que cria um botão para cada ponte. As barrinhas coloridas ao lado mostram o nível mais grave da ponte, calculado por `maiorNivel()`.
4. Ao clicar numa ponte, `selecionarPonte()` encontra a ponte pelo `id` e chama `mostrarDetalhesPonte()`, que monta:
   - a representação ilustrativa da ponte (`criarEsquema()`), com as duas margens, o arco, o rio e um marcador numerado para cada ponto crítico, colocado de acordo com o campo `posicao`;
   - a barra de distribuição e o resumo de quantos pontos há em cada nível (`criarResumoNiveis()`);
   - os cartões dos pontos críticos com número, localização, descrição e nível (`criarCartaoPonto()`).
5. Cada cartão tem o botão **Ver rotas alternativas**, que abre ou fecha a lista de rotas pela função `alternarRotas()`.
6. O desenho e os cartões são ligados:
   - clicar num número do desenho leva até o cartão e destaca ele (`irParaPonto()`);
   - passar o mouse num cartão acende o número no desenho (`realcarMarcador()`).
7. Quando não há pontos críticos ou rotas cadastradas, o sistema mostra uma mensagem avisando.
8. **(v0.2)** Acima da lista ficam os botões do filtro (**Todos**, **Alto**, **Médio**, **Baixo**), criados por `mostrarFiltro()`. Ao clicar num deles, `aplicarFiltro()`:
   - guarda o nível escolhido na variável `filtroAtual`;
   - remonta a lista só com as pontes que têm pelo menos um ponto desse nível (`pontePassaNoFiltro()`);
   - se havia uma ponte aberta e ela continua na lista, mostra de novo só os pontos desse nível (`pontoPassaNoFiltro()`); se ela saiu da lista, volta para a tela "Nenhuma ponte selecionada".

Os cliques da área de detalhes são tratados num único "ouvinte" (`areaDetalhes.addEventListener`), porque o conteúdo é recriado toda vez que outra ponte é escolhida.

### Visual e animações

- Toda a parte visual fica no `css/style.css`, organizado em seções numeradas.
- As animações (desenho da ponte, ondas, entrada dos cartões, abrir/fechar rotas) são feitas só com CSS, mexendo em `transform` e `opacity`, que são leves para o navegador.
- O topo da página (seção 3 do CSS) tem várias camadas: manchas de luz que se movem devagar, um "chão" quadriculado em perspectiva com linhas vindo na direção da tela e o título que sai do desfoque palavra por palavra.
- O `animacoes.js` faz:
  - **Tráfego nas pontes:** um `<canvas>` em cima do desenho mostra carros como pontos de luz. Perto de um gargalo a velocidade cai, os carros formam fila e mudam de cor (azul quando está livre, amarelo quando está lento, vermelho quando para). A mesma função, `criarCenaTrafego()`, desenha o tráfego do topo e o do desenho da ponte selecionada. Na ponte selecionada, os gargalos ficam nos mesmos lugares dos marcadores, e o nível de cada ponto define quanto ele segura o trânsito (alto segura mais que médio, que segura mais que baixo). É uma **ilustração** e a legenda diz "tráfego simulado" (RN07). A animação só roda enquanto o desenho está visível na tela.
  - **Fundo que desliza na lista:** ao escolher outra ponte, o fundo azul desliza até ela (`iniciarDestaqueLista()`). No celular fica o destaque normal.
  - **Mouse:** uma luz segue o cursor no fundo, o painel da ponte inclina em 3D na direção do mouse e o botão "Consultar pontes" é "magnético" (puxa levemente na direção do cursor).
  - **Profundidade ao rolar:** o conteúdo do topo sobe mais devagar e vai sumindo (desligado no celular).
- Na área de detalhes (seção 20 do CSS), o cabeçalho da ponte entra linha por linha, os marcadores de nível alto e médio soltam uma onda, a faixa colorida dos cartões desce, o número do ponto "salta" e as barrinhas do nível sobem uma depois da outra.
- Os botões do topo usam a lógica que já existia: **Consultar pontes** rola até a lista, e **Ver pontos de nível alto** liga o filtro Alto (RF08) e rola até a lista.
- Se a pessoa ativou "reduzir movimento" no sistema operacional, todas as animações são desligadas (seções 13, 19 e 20 do CSS e a constante `movimentoReduzido` no `app.js`). O desenho do tráfego fica parado, já com a fila formada.
- O nível de congestionamento não depende só da cor: tem o texto escrito e as barrinhas (1 = baixo, 2 = médio, 3 = alto).
- A fonte (Nunito) vem do Google Fonts. Sem internet, o navegador usa uma fonte padrão e o site continua funcionando.
- No celular, a lista de pontes vira um carrossel que rola para os lados.

### Como cadastrar uma nova ponte

Abra `js/dados.js`, copie um dos blocos de ponte, cole no final da lista `PONTES` e troque as informações. O `nivel` deve ser sempre `"baixo"`, `"medio"` ou `"alto"` (RN03). A `posicao` (de 0 a 100) diz onde o ponto aparece no desenho da ponte: 0 é o começo (primeiro bairro da região), 100 é o fim.

## Relação entre requisitos e código

| Requisito / regra | Onde está no código |
|---|---|
| RF01 / RN01: listar pontes cadastradas | `mostrarListaPontes()` em `app.js` |
| RF02: selecionar uma ponte | `selecionarPonte()` em `app.js` |
| RF03 / RN02: pontos críticos da ponte | `mostrarDetalhesPonte()` em `app.js` |
| RF04 / RN03 / RN04: localização, descrição e nível | `criarCartaoPonto()` em `app.js` |
| RF05 / RF06 / RN06: rotas alternativas | `criarListaRotas()` e `alternarRotas()` em `app.js` |
| RF07 / RNF06: aviso de ausência de dados | mensagens `.mensagem-vazia` em `app.js` |
| CA06 / RN05: representação ilustrativa | `criarEsquema()` em `app.js` |
| RN05 / RN07: dados cadastrados, sem tempo real | `dados.js` + aviso no topo do `index.html` |
| RNF01: textos em português | todos os arquivos |
| RF08 / RN08: filtro por nível (v0.2) | `mostrarFiltro()`, `aplicarFiltro()`, `pontePassaNoFiltro()` e `pontoPassaNoFiltro()` em `app.js` |

## Roteiro para executar os testes

| Teste | Como executar |
|---|---|
| T01 / CA01 | Abrir o `index.html` e verificar se a lista de pontes aparece. |
| T02 / CA02 | Clicar em **Ponte Duarte Coelho** e verificar se o nome, a região e a descrição aparecem. |
| T03 / CA03 | Com a Ponte Duarte Coelho selecionada, verificar se aparecem os 2 pontos críticos. Clicar em **Ponte do Limoeiro** e verificar a mensagem de que não há pontos críticos cadastrados. |
| T04 / CA04 e CA05 | Em qualquer ponto crítico, verificar o nível (Baixo, Médio ou Alto), a localização e a descrição. |
| T05 / CA07 e CA08 | Em **Saída para a Av. Guararapes**, clicar em *Ver rotas alternativas* e verificar a rota. Em **Acesso pela Av. Conde da Boa Vista**, clicar no mesmo botão e verificar a mensagem de que não há rota cadastrada. |
| T06 / CA09 | Verificar o aviso no topo da página informando que os dados são simulados e não são em tempo real. |
| T07 / CA10 | Clicar em **Alto** e verificar se a lista mostra só Duarte Coelho, Maurício de Nassau, Giratória e Paulo Guerra (a Ponte do Limoeiro some). |
| T08 / CA11 | Com **Alto** ligado, abrir a **Ponte Duarte Coelho** e verificar se aparece só o ponto 1 (*Saída para a Av. Guararapes*), com a faixa "Mostrando 1 de 2 pontos críticos". Trocar para **Médio** e verificar se aparece só o ponto 2. |
| T09 / CA12 | Com a Duarte Coelho aberta, clicar em **Baixo** e verificar se a tela volta para "Nenhuma ponte selecionada" e a lista mostra só a Ponte Princesa Isabel. |
| T10 / CA13 | Com um filtro ligado, clicar em **Mostrar todos** (ou em **Todos**) e verificar se as 6 pontes e todos os pontos voltam. |

## Evolução da v0.2: filtro por nível de congestionamento

**Necessidade identificada na v0.1:** a lista mostra todas as pontes juntas. Para descobrir quais têm congestionamento alto, a pessoa precisa abrir uma por uma ou reparar nas barrinhas coloridas de cada ponte.

**Melhoria escolhida:** um filtro por nível de congestionamento (Todos, Alto, Médio, Baixo) acima da lista de pontes.

**Comportamento esperado:**
- Ao abrir o site, o filtro começa em **Todos** e tudo funciona como na v0.1.
- Cada botão do filtro mostra quantas pontes aparecem naquela opção.
- Com um nível escolhido, a lista mostra só as pontes com pelo menos um ponto crítico desse nível.
- Na ponte aberta, aparecem só os pontos desse nível, no desenho e nos cartões. Cada ponto mantém o seu número original, e uma faixa informa quantos pontos estão aparecendo e tem o botão **Mostrar todos**.
- Se a ponte aberta não tiver pontos do nível escolhido, ela sai da lista e a tela volta para "Nenhuma ponte selecionada".
- Se nenhuma ponte tiver pontos do nível escolhido, o sistema avisa (mesma ideia do RF07).

**Requisito e regra novos:**

| ID | Descrição |
|---|---|
| RF08 | Permitir filtrar as pontes e os pontos críticos pelo nível de congestionamento (todos, alto, médio ou baixo). |
| RN08 | Com um nível escolhido, só aparecem as pontes com pelo menos um ponto crítico desse nível e, dentro delas, só os pontos desse nível. A opção "todos" mostra tudo, como na v0.1. |

**Critérios de aceitação:**

| Critério | Dado | Quando | Então | Referência |
|---|---|---|---|---|
| CA10: Filtrar a lista | Existem pontes com pontos de níveis diferentes. | O usuário escolhe um nível no filtro. | A lista mostra só as pontes com pelo menos um ponto desse nível. | RF08 / RN08 |
| CA11: Filtrar os pontos da ponte | Uma ponte está aberta e tem pontos do nível escolhido. | O usuário escolhe esse nível. | Só os pontos desse nível aparecem no desenho e nos cartões, com o número original e o aviso "Mostrando X de Y". | RF08 / RN08 |
| CA12: Ponte fora do filtro | Uma ponte está aberta e não tem pontos do nível escolhido. | O usuário escolhe esse nível. | A ponte sai da lista e a tela volta para "Nenhuma ponte selecionada". Se nenhuma ponte tiver esse nível, o sistema avisa. | RF08 / RF07 / RN08 |
| CA13: Voltar a ver tudo | Há um filtro ligado. | O usuário clica em "Todos" ou em "Mostrar todos". | Todas as pontes e todos os pontos voltam a aparecer. | RF08 / RN08 |
