// =============================================================
// LÓGICA DA PÁGINA
// =============================================================
// Este arquivo usa a lista PONTES (do arquivo dados.js) para:
//   1. mostrar os números gerais no topo;
//   2. montar a lista de pontes na tela (RF01);
//   3. mostrar os detalhes da ponte escolhida (RF02 a RF04);
//   4. desenhar a representação ilustrativa da ponte (CA06);
//   5. abrir e fechar as rotas alternativas de cada ponto (RF05 e RF06);
//   6. avisar quando não houver dados cadastrados (RF07);
//   7. filtrar as pontes e os pontos pelo nível de congestionamento
//      (melhoria da v0.2, RF08).
// =============================================================


// -------------------------------------------------------------
// CONFIGURAÇÕES
// -------------------------------------------------------------

// Como cada nível aparece escrito na tela (RN03)
const NIVEIS = {
  baixo: "Baixo",
  medio: "Médio",
  alto: "Alto"
};

// Ordem do mais grave para o mais leve
const ORDEM_NIVEIS = ["alto", "medio", "baixo"];

// Se a pessoa pediu ao sistema operacional para reduzir animações,
// o site respeita (acessibilidade)
const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Desenhos dos ícones (formato SVG)
const ICONES = {
  local: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  texto: '<path d="M17 6.1H3"/><path d="M21 12.1H3"/><path d="M15.1 18H3"/>',
  rota: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  seta: '<path d="m6 9 6 6 6-6"/>',
  ok: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'
};

// Devolve o HTML de um ícone pelo nome
function icone(nome, classeExtra) {
  const classes = classeExtra ? "icone " + classeExtra : "icone";
  return `<svg class="${classes}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome]}</svg>`;
}

// Três barrinhas que indicam o nível (1 barra = baixo, 3 = alto)
function barrasNivel() {
  return '<span class="barras" aria-hidden="true"><i></i><i></i><i></i></span>';
}

// Elementos do HTML que vamos preencher
const listaPontes = document.getElementById("lista-pontes");
const areaDetalhes = document.getElementById("detalhes-ponte");
const areaFiltro = document.getElementById("filtro-niveis");

// Guarda a tela "Nenhuma ponte selecionada" para poder voltar a ela
const htmlEstadoInicial = areaDetalhes.innerHTML;

// Estado da tela
let filtroAtual = "todos";        // "todos", "alto", "medio" ou "baixo" (RF08)
let idPonteSelecionada = null;    // id da ponte aberta nos detalhes


// -------------------------------------------------------------
// NÚMEROS GERAIS DO TOPO
// -------------------------------------------------------------
function mostrarNumerosGerais() {
  let totalPontos = 0;
  let totalRotas = 0;

  for (const ponte of PONTES) {
    totalPontos += ponte.pontosCriticos.length;
    for (const ponto of ponte.pontosCriticos) {
      totalRotas += ponto.rotas.length;
    }
  }

  animarNumero(document.getElementById("total-pontes"), PONTES.length);
  animarNumero(document.getElementById("total-pontos"), totalPontos);
  animarNumero(document.getElementById("total-rotas"), totalRotas);
}

// Faz o número "subir" de 0 até o valor final
function animarNumero(elemento, valorFinal) {
  if (movimentoReduzido) {
    elemento.textContent = valorFinal;
    return;
  }

  const duracao = 1200; // em milissegundos
  const inicio = performance.now();

  function passo(agora) {
    const progresso = Math.min((agora - inicio) / duracao, 1);
    const suavizado = 1 - Math.pow(1 - progresso, 3); // começa rápido e desacelera
    elemento.textContent = Math.round(valorFinal * suavizado);

    if (progresso < 1) {
      requestAnimationFrame(passo);
    }
  }

  requestAnimationFrame(passo);
}


// -------------------------------------------------------------
// RF01 / RN01: mostrar somente as pontes cadastradas
// -------------------------------------------------------------
function mostrarListaPontes() {
  listaPontes.innerHTML = "";

  if (PONTES.length === 0) {
    listaPontes.innerHTML = '<li class="mensagem-vazia">Nenhuma ponte cadastrada.</li>';
    return;
  }

  // RF08: mostra só as pontes que passam no filtro escolhido
  const pontesVisiveis = PONTES.filter(pontePassaNoFiltro);

  if (pontesVisiveis.length === 0) {
    // RF07 / RN08: nenhuma ponte com pontos desse nível
    listaPontes.innerHTML = `<li class="mensagem-vazia">Nenhuma ponte com pontos críticos de nível ${NIVEIS[filtroAtual].toLowerCase()} cadastrados.</li>`;
    return;
  }

  pontesVisiveis.forEach(function (ponte, indice) {
    const item = document.createElement("li");
    const botao = document.createElement("button");
    const nivel = maiorNivel(ponte);
    const textoNivel = nivel ? "Nível mais alto: " + NIVEIS[nivel] : "Sem pontos críticos";
    const escolhida = ponte.id === idPonteSelecionada;

    item.style.setProperty("--i", indice); // usado para animar um item depois do outro

    botao.type = "button";
    botao.className = escolhida ? "botao-ponte ativo" : "botao-ponte";
    botao.dataset.id = ponte.id;
    botao.dataset.nivel = nivel || "nenhum";
    botao.setAttribute("aria-pressed", String(escolhida));
    botao.innerHTML = `
      <span class="nome-ponte">${ponte.nome}</span>
      <span class="regiao-ponte">${ponte.regiao}</span>
      <span class="qtd-pontos">${textoQuantidadePontos(ponte.pontosCriticos.length)}</span>
      <span class="indicador" title="${textoNivel}">${barrasNivel()}</span>
      <span class="sr-only">${textoNivel}</span>
    `;

    // Quando clicar, mostra os detalhes dessa ponte
    botao.addEventListener("click", function () {
      selecionarPonte(ponte.id);
    });

    item.appendChild(botao);
    listaPontes.appendChild(item);
  });
}

// Texto que aparece embaixo do nome de cada ponte na lista
function textoQuantidadePontos(quantidade) {
  if (quantidade === 0) {
    return "Sem pontos críticos cadastrados";
  }
  if (quantidade === 1) {
    return "1 ponto crítico";
  }
  return quantidade + " pontos críticos";
}

// Descobre o nível mais grave entre os pontos de uma ponte
function maiorNivel(ponte) {
  for (const nivel of ORDEM_NIVEIS) {
    const existe = ponte.pontosCriticos.some(function (ponto) {
      return ponto.nivel === nivel;
    });
    if (existe) {
      return nivel;
    }
  }
  return null; // a ponte não tem pontos críticos
}


// -------------------------------------------------------------
// RF02: selecionar uma ponte
// -------------------------------------------------------------
function selecionarPonte(id) {
  const ponte = PONTES.find(function (p) {
    return p.id === id;
  });

  // RN01: se a ponte não estiver cadastrada, não faz nada
  if (!ponte) {
    return;
  }

  idPonteSelecionada = ponte.id;

  // Destaca na lista a ponte escolhida
  const botoes = document.querySelectorAll(".botao-ponte");
  for (const botao of botoes) {
    const escolhido = botao.dataset.id === id;
    botao.classList.toggle("ativo", escolhido);
    botao.setAttribute("aria-pressed", String(escolhido));

    // No celular a lista rola para os lados: mostra a ponte escolhida
    if (escolhido) {
      botao.scrollIntoView({
        behavior: movimentoReduzido ? "auto" : "smooth",
        block: "nearest",
        inline: "nearest"
      });
    }
  }

  mostrarDetalhesPonte(ponte);
}


// -------------------------------------------------------------
// RF03 / RF07: mostrar os pontos críticos da ponte escolhida
// -------------------------------------------------------------
function mostrarDetalhesPonte(ponte) {
  const pontos = ponte.pontosCriticos;

  // Cada ponto guarda o seu número original (1, 2, 3...), para que o número
  // do desenho e do cartão continue o mesmo com o filtro ligado.
  const pontosVisiveis = pontos
    .map(function (ponto, indice) {
      return { ponto: ponto, numero: indice + 1 };
    })
    .filter(function (item) {
      return pontoPassaNoFiltro(item.ponto);
    });

  let html = `
    <div class="detalhes-conteudo">
      <div class="detalhes-topo">
        <span class="rotulo">Ponte selecionada</span>
        <h2>${ponte.nome}</h2>
        <p class="regiao">${icone("local")} ${ponte.regiao}</p>
        <p class="descricao-ponte">${ponte.descricao}</p>
      </div>

      ${criarEsquema(ponte, pontosVisiveis)}
      ${criarResumoNiveis(pontos)}

      <h3>Pontos críticos de congestionamento</h3>
      ${criarAvisoFiltro(pontosVisiveis.length, pontos.length)}
  `;

  if (pontos.length === 0) {
    // RF07 / RNF06: avisar quando não houver pontos críticos
    html += `
      <p class="mensagem-vazia mensagem-grande">
        ${icone("ok")}
        <span>Não há pontos críticos cadastrados para esta ponte.</span>
      </p>
    `;
  } else if (pontosVisiveis.length === 0) {
    // RN08: a ponte tem pontos, mas nenhum do nível filtrado
    html += `
      <p class="mensagem-vazia">
        ${icone("ok")}
        <span>Esta ponte não tem pontos críticos de nível ${NIVEIS[filtroAtual].toLowerCase()} cadastrados.</span>
      </p>
    `;
  } else {
    html += '<ul class="lista-pontos">';
    pontosVisiveis.forEach(function (item, indice) {
      html += criarCartaoPonto(item.ponto, item.numero, indice);
    });
    html += "</ul>";
  }

  html += "</div>";
  areaDetalhes.innerHTML = html;
}


// -------------------------------------------------------------
// CA06: representação ilustrativa da ponte
// Desenha as duas margens, o arco, o rio e um marcador numerado
// para cada ponto crítico, na posição cadastrada em dados.js.
// -------------------------------------------------------------
function criarEsquema(ponte, pontosVisiveis) {
  // A região tem os dois bairros separados por " e " (ex.: "Boa Vista e Santo Antônio")
  const margens = ponte.regiao.split(" e ");
  let marcadores = "";

  // Só aparecem no desenho os pontos que passam no filtro (RF08)
  pontosVisiveis.forEach(function (item, indice) {
    const ponto = item.ponto;
    const numero = item.numero;
    const posicao = typeof ponto.posicao === "number" ? ponto.posicao : 50;
    const lado = posicao < 50 ? "lado-inicio" : "lado-fim"; // para onde a etiqueta abre
    const nomeNivel = (NIVEIS[ponto.nivel] || "não informado").toLowerCase();

    marcadores += `
      <button type="button" class="marcador ${lado}" data-nivel="${ponto.nivel}"
        data-alvo="ponto-${ponto.id}" style="--pos: ${posicao}; --i: ${indice}"
        aria-label="Ponto ${numero}: ${ponto.nome}, congestionamento ${nomeNivel}. Ir para os detalhes.">
        <span class="marcador-pino">${numero}</span>
        <span class="marcador-nome" aria-hidden="true">${ponto.nome}</span>
      </button>
    `;
  });

  const legenda = pontosVisiveis.length > 0
    ? "Representação ilustrativa, fora de escala, com tráfego simulado. Clique em um número para ver o ponto."
    : "Representação ilustrativa, fora de escala, com tráfego simulado.";

  return `
    <figure class="esquema">
      <div class="esquema-cena">
        <span class="margem margem-inicio">${margens[0]}</span>
        <span class="margem margem-fim">${margens[1] || ""}</span>
        <div class="terra terra-inicio" aria-hidden="true"></div>
        <div class="terra terra-fim" aria-hidden="true"></div>

        <svg class="esquema-arco" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
          <path class="arco-linha" pathLength="1" d="M0 100 Q300 -40 600 100"/>
          <path class="pendurais" pathLength="1"
            d="M75 69 V100 M150 47.5 V100 M225 34.4 V100 M300 30 V100 M375 34.4 V100 M450 47.5 V100 M525 69 V100"/>
        </svg>
        <div class="esquema-tabuleiro" aria-hidden="true"></div>

        <!-- Carros passando pela ponte: desenhados pelo animacoes.js -->
        <canvas class="esquema-trafego" aria-hidden="true"></canvas>

        <div class="esquema-rio" aria-hidden="true">
          <svg class="onda-rio" viewBox="0 0 2880 80" preserveAspectRatio="none">
            <path d="M0 40 Q180 10 360 40 T720 40 T1080 40 T1440 40 T1800 40 T2160 40 T2520 40 T2880 40 V80 H0 Z"/>
          </svg>
          <svg class="onda-rio onda-rio-2" viewBox="0 0 2880 80" preserveAspectRatio="none">
            <path d="M0 40 Q180 10 360 40 T720 40 T1080 40 T1440 40 T1800 40 T2160 40 T2520 40 T2880 40 V80 H0 Z"/>
          </svg>
        </div>

        ${marcadores}
      </div>
      <figcaption>${legenda}</figcaption>
    </figure>
  `;
}


// -------------------------------------------------------------
// Resumo: barra de distribuição + quantos pontos em cada nível
// -------------------------------------------------------------
function criarResumoNiveis(pontos) {
  if (pontos.length === 0) {
    return "";
  }

  let barra = '<div class="distribuicao" aria-hidden="true">';
  let etiquetas = '<ul class="resumo-niveis" aria-label="Pontos críticos por nível">';
  let segmento = 0;

  for (const nivel of ORDEM_NIVEIS) {
    const quantidade = pontos.filter(function (ponto) {
      return ponto.nivel === nivel;
    }).length;

    // Cada pedaço da barra é proporcional à quantidade de pontos
    if (quantidade > 0) {
      barra += `<span data-nivel="${nivel}" style="flex-grow: ${quantidade}; --i: ${segmento}"></span>`;
      segmento++;
    }

    const classeZerado = quantidade === 0 ? " zerado" : "";
    etiquetas += `
      <li class="resumo-item${classeZerado}" data-nivel="${nivel}">
        ${barrasNivel()}
        <strong>${quantidade}</strong> ${NIVEIS[nivel].toLowerCase()}
      </li>
    `;
  }

  barra += "</div>";
  etiquetas += "</ul>";
  return `<div class="resumo">${barra}${etiquetas}</div>`;
}


// -------------------------------------------------------------
// RF04: localização, descrição e nível de cada ponto crítico
// -------------------------------------------------------------
// numero: número do ponto na ponte (igual ao do desenho)
// indice: posição na lista que está na tela (usado só na animação de entrada)
function criarCartaoPonto(ponto, numero, indice) {
  const idAreaRotas = "rotas-" + ponto.id;
  const nomeNivel = NIVEIS[ponto.nivel] || "Não informado";
  const contagemRotas = ponto.rotas.length > 0
    ? `<span class="contagem">${ponto.rotas.length}</span>`
    : "";

  return `
    <li class="cartao-ponto" id="ponto-${ponto.id}" tabindex="-1"
      data-nivel="${ponto.nivel}" style="--i: ${indice}">
      <div class="cabecalho-ponto">
        <div class="titulo-ponto">
          <span class="numero-ponto" aria-hidden="true">${numero}</span>
          <h4>${ponto.nome}</h4>
        </div>
        <span class="nivel">${barrasNivel()} Congestionamento ${nomeNivel}</span>
      </div>

      <dl class="info-ponto">
        <div>
          <dt>${icone("local")} Localização</dt>
          <dd>${ponto.localizacao}</dd>
        </div>
        <div>
          <dt>${icone("texto")} Descrição</dt>
          <dd>${ponto.descricao}</dd>
        </div>
      </dl>

      <button type="button" class="botao-rotas" aria-expanded="false" aria-controls="${idAreaRotas}">
        ${icone("rota")}
        <span class="rotulo-botao">Ver rotas alternativas</span>
        ${contagemRotas}
        ${icone("seta", "seta")}
      </button>

      <div id="${idAreaRotas}" class="area-rotas" aria-hidden="true">
        <div class="area-rotas-interna">
          <div class="area-rotas-conteudo">
            ${criarListaRotas(ponto.rotas)}
          </div>
        </div>
      </div>
    </li>
  `;
}


// -------------------------------------------------------------
// RF05 / RF06 / RN06: rotas alternativas cadastradas
// -------------------------------------------------------------
function criarListaRotas(rotas) {
  if (rotas.length === 0) {
    // CA08: avisar quando não houver rota alternativa
    return `
      <p class="mensagem-vazia">
        ${icone("rota")}
        <span>Não há rota alternativa cadastrada para este ponto.</span>
      </p>
    `;
  }

  let html = '<ol class="lista-rotas">';
  rotas.forEach(function (rota, indice) {
    html += `
      <li class="rota" style="--i: ${indice}">
        <p class="trajeto">
          <span class="trajeto-ponto">${rota.origem}</span>
          <span class="trajeto-linha" aria-hidden="true"></span>
          <span class="sr-only">até</span>
          <span class="trajeto-ponto destino">${rota.destino}</span>
        </p>
        <p class="rota-descricao">${rota.descricao}</p>
      </li>
    `;
  });
  html += "</ol>";
  return html;
}

// Abre ou fecha a área de rotas de um ponto crítico
function alternarRotas(botao) {
  const area = document.getElementById(botao.getAttribute("aria-controls"));
  const vaiAbrir = !area.classList.contains("aberta");

  area.classList.toggle("aberta", vaiAbrir);
  area.setAttribute("aria-hidden", String(!vaiAbrir));
  botao.setAttribute("aria-expanded", String(vaiAbrir));
  botao.querySelector(".rotulo-botao").textContent = vaiAbrir
    ? "Ocultar rotas alternativas"
    : "Ver rotas alternativas";
}


// -------------------------------------------------------------
// v0.2 / RF08: FILTRO POR NÍVEL DE CONGESTIONAMENTO
// -------------------------------------------------------------

// RN08: com um nível escolhido, a ponte aparece se tiver pelo menos
// um ponto crítico desse nível. Com "todos", aparecem todas.
function pontePassaNoFiltro(ponte) {
  return filtroAtual === "todos" || ponte.pontosCriticos.some(pontoPassaNoFiltro);
}

function pontoPassaNoFiltro(ponto) {
  return filtroAtual === "todos" || ponto.nivel === filtroAtual;
}

// Quantas pontes aparecem em cada opção do filtro
function contarPontes(nivel) {
  if (nivel === "todos") {
    return PONTES.length;
  }
  return PONTES.filter(function (ponte) {
    return ponte.pontosCriticos.some(function (ponto) {
      return ponto.nivel === nivel;
    });
  }).length;
}

// Cria os botões "Todos", "Alto", "Médio" e "Baixo"
function mostrarFiltro() {
  const opcoes = ["todos"].concat(ORDEM_NIVEIS);
  let html = "";

  for (const opcao of opcoes) {
    const ativo = opcao === filtroAtual;
    const nome = opcao === "todos" ? "Todos" : NIVEIS[opcao];
    const barras = opcao === "todos" ? "" : barrasNivel();
    const atributoNivel = opcao === "todos" ? "" : `data-nivel="${opcao}"`;
    const quantidade = contarPontes(opcao);
    const textoQuantidade = quantidade === 1 ? "1 ponte" : quantidade + " pontes";

    html += `
      <button type="button" class="chip-filtro" data-filtro="${opcao}" ${atributoNivel}
        aria-pressed="${ativo}">
        ${barras}
        <span>${nome}</span>
        <span class="chip-qtd" aria-hidden="true">${quantidade}</span>
        <span class="sr-only">(${textoQuantidade})</span>
      </button>
    `;
  }

  areaFiltro.innerHTML = html;
}

// Troca o filtro e atualiza a lista e os detalhes
function aplicarFiltro(nivel) {
  filtroAtual = nivel;

  for (const botao of areaFiltro.querySelectorAll(".chip-filtro")) {
    botao.setAttribute("aria-pressed", String(botao.dataset.filtro === nivel));
  }

  listaPontes.classList.add("refiltrada"); // a lista entra sem o atraso da abertura da página
  mostrarListaPontes();

  if (idPonteSelecionada === null) {
    return;
  }

  const ponte = PONTES.find(function (p) {
    return p.id === idPonteSelecionada;
  });

  if (ponte && pontePassaNoFiltro(ponte)) {
    // A ponte continua na lista: mostra só os pontos do nível escolhido
    mostrarDetalhesPonte(ponte);
  } else {
    // A ponte saiu da lista: volta para a tela inicial
    idPonteSelecionada = null;
    areaDetalhes.innerHTML = htmlEstadoInicial;
  }
}

// Faixa acima dos cartões dizendo que o filtro está ligado
function criarAvisoFiltro(quantidadeVisivel, quantidadeTotal) {
  if (filtroAtual === "todos" || quantidadeTotal === 0) {
    return "";
  }

  return `
    <p class="aviso-filtro" data-nivel="${filtroAtual}">
      ${barrasNivel()}
      <span class="aviso-filtro-texto">Filtro: nível <strong>${NIVEIS[filtroAtual].toLowerCase()}</strong>.
      Mostrando ${quantidadeVisivel} de ${quantidadeTotal} pontos críticos desta ponte.</span>
      <button type="button" class="limpar-filtro">Mostrar todos</button>
    </p>
  `;
}

areaFiltro.addEventListener("click", function (evento) {
  const botao = evento.target.closest(".chip-filtro");
  if (botao && botao.dataset.filtro !== filtroAtual) {
    aplicarFiltro(botao.dataset.filtro);
  }
});


// -------------------------------------------------------------
// LIGAÇÃO ENTRE O DESENHO E OS CARTÕES
// -------------------------------------------------------------

// Clicou num marcador do desenho: vai até o cartão e destaca ele
function irParaPonto(idCartao) {
  const cartao = document.getElementById(idCartao);
  if (!cartao) {
    return;
  }

  cartao.scrollIntoView({
    behavior: movimentoReduzido ? "auto" : "smooth",
    block: "center"
  });
  cartao.focus({ preventScroll: true }); // leva o foco do teclado para o cartão

  // Tira e coloca a classe de novo para a animação repetir a cada clique
  cartao.classList.remove("destacado");
  void cartao.offsetWidth; // força o navegador a "perceber" que a classe saiu
  cartao.classList.add("destacado");
}

// Mouse em cima de um cartão: acende o marcador com o mesmo número
function realcarMarcador(idCartao) {
  const marcadores = areaDetalhes.querySelectorAll(".marcador");
  for (const marcador of marcadores) {
    marcador.classList.toggle("realce", marcador.dataset.alvo === idCartao);
  }
}


// -------------------------------------------------------------
// EVENTOS DA ÁREA DE DETALHES
// Como o conteúdo é recriado a cada ponte escolhida, os eventos ficam
// na área inteira e descobrimos em qual elemento a pessoa mexeu.
// -------------------------------------------------------------
areaDetalhes.addEventListener("click", function (evento) {
  if (evento.target.closest(".limpar-filtro")) {
    aplicarFiltro("todos");
    return;
  }

  const botaoRotas = evento.target.closest(".botao-rotas");
  if (botaoRotas) {
    alternarRotas(botaoRotas);
    return;
  }

  const marcador = evento.target.closest(".marcador");
  if (marcador) {
    irParaPonto(marcador.dataset.alvo);
  }
});

areaDetalhes.addEventListener("pointerover", function (evento) {
  const cartao = evento.target.closest(".cartao-ponto");
  realcarMarcador(cartao ? cartao.id : null);
});

areaDetalhes.addEventListener("pointerleave", function () {
  realcarMarcador(null);
});

// Brilho que acompanha o mouse dentro do cartão
areaDetalhes.addEventListener("pointermove", function (evento) {
  const cartao = evento.target.closest(".cartao-ponto");
  if (!cartao) {
    return;
  }
  const caixa = cartao.getBoundingClientRect();
  cartao.style.setProperty("--x", evento.clientX - caixa.left + "px");
  cartao.style.setProperty("--y", evento.clientY - caixa.top + "px");
});


// -------------------------------------------------------------
// BOTÕES DO TOPO
// -------------------------------------------------------------

// Rola a página até a lista de pontes
function irParaLista() {
  document.getElementById("painel-pontes").scrollIntoView({
    behavior: movimentoReduzido ? "auto" : "smooth",
    block: "start"
  });
}

// "Consultar pontes": só leva até a lista
document.getElementById("botao-consultar").addEventListener("click", function (evento) {
  evento.preventDefault();
  irParaLista();
});

// "Ver pontos de nível alto": liga o filtro Alto (RF08) e leva até a lista
document.getElementById("botao-ver-alto").addEventListener("click", function () {
  if (filtroAtual !== "alto") {
    aplicarFiltro("alto");
  }
  irParaLista();
});


// -------------------------------------------------------------
// Ao abrir a página
// -------------------------------------------------------------
mostrarNumerosGerais();
mostrarFiltro();
mostrarListaPontes();
