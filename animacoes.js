// =============================================================
// ANIMAÇÕES (só decoração)
// =============================================================
// Este arquivo cuida apenas do visual:
//   1. carros (luzes) atravessando a ponte e formando fila nos gargalos,
//      no desenho do topo e no desenho da ponte selecionada;
//   2. o destaque que desliza até a ponte escolhida na lista;
//   3. a luz que segue o mouse e a inclinação 3D do desenho do topo;
//   4. o efeito de profundidade ao rolar a página;
//   5. o botão principal "magnético" e o brilho nos cartões de números.
//
// Nada aqui muda os dados de dados.js. O tráfego desenhado é uma
// ilustração e NÃO representa trânsito real (RN07).
//
// Se a pessoa pediu ao sistema para reduzir animações, quase tudo fica
// parado (a constante movimentoReduzido vem do app.js).
// =============================================================

const telaComMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const elementoHero = document.querySelector(".hero");


// -------------------------------------------------------------
// 1. TRÁFEGO (canvas)
// -------------------------------------------------------------
// Cada carro é um pontinho de luz com rastro. Perto de um gargalo a
// velocidade cai, os carros formam fila e a cor muda:
// azul quando está livre, amarelo quando está lento, vermelho quando para.

// Cores usadas conforme a velocidade
const COR_LIVRE = [103, 232, 249];
const COR_LENTO = [251, 191, 36];
const COR_PARADO = [251, 113, 133];

// Força de cada nível no desenho da ponte selecionada (RN03)
const FORCA_DO_NIVEL = { alto: 0.85, medio: 0.6, baixo: 0.3 };

// Mistura duas cores (t = 0 dá a cor A, t = 1 dá a cor B)
function misturarCor(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

function corPelaVelocidade(proporcao) {
  if (proporcao >= 0.7) {
    return COR_LIVRE;
  }
  if (proporcao >= 0.4) {
    return misturarCor(COR_LENTO, COR_LIVRE, (proporcao - 0.4) / 0.3);
  }
  return misturarCor(COR_PARADO, COR_LENTO, Math.max(0, (proporcao - 0.15) / 0.25));
}

// Cria uma "cena" de tráfego desenhada num canvas.
//   canvas:            o elemento <canvas>
//   larguraCena:       largura da cena em unidades (as posições x usam essa medida)
//   alturaCena:        altura em unidades; se for null, o y é medido em pixels
//   velocidadeMaxima:  unidades por segundo
//   atrasoEntrada:     segundos até os carros aparecerem
//   faixas:            lista de faixas { y, sentido (1 ou -1), tamanho, brilho, gargalos }
//   aneis:             pontos { x, y } com uma onda vermelha pulsando
// Devolve um objeto com a função parar(), ou null se não houver canvas.
function criarCenaTrafego(opcoes) {
  const canvas = opcoes.canvas;
  const pincel = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  if (!pincel) {
    return null; // navegador sem canvas: a página funciona normalmente sem o tráfego
  }

  const faixas = opcoes.faixas.map(function (faixa) {
    return Object.assign({ carros: [], espera: 0 }, faixa);
  });
  const criadaEm = performance.now();
  const largura = opcoes.larguraCena;
  const vMax = opcoes.velocidadeMaxima;

  let escalaX = 1;
  let escalaY = 1;
  let rodando = false;
  let ativa = true;
  let tempoAnterior = 0;
  let observador = null;

  // Velocidade que o carro "gostaria" de ter naquele ponto da ponte
  function velocidadeDesejada(faixa, x) {
    let fator = 1;
    for (const gargalo of faixa.gargalos) {
      const distancia = x - gargalo.x;
      fator *= 1 - gargalo.forca * Math.exp(-(distancia * distancia) / (2 * gargalo.alcance * gargalo.alcance));
    }
    return vMax * fator;
  }

  // Move todos os carros um pouquinho (dt = segundos desde o último quadro)
  function atualizar(dt) {
    for (const faixa of faixas) {
      const entrada = faixa.sentido > 0 ? -20 : largura + 20;

      // Cria um carro novo de vez em quando, se houver espaço na entrada
      faixa.espera -= dt;
      const ultimo = faixa.carros[faixa.carros.length - 1];
      const temEspaco = !ultimo || Math.abs(ultimo.x - entrada) > 20;
      if (faixa.espera <= 0 && temEspaco) {
        faixa.carros.push({ x: entrada, velocidade: vMax * 0.85 });
        faixa.espera = 0.3 + Math.random() * 0.75;
      }

      // Cada carro respeita o carro da frente (a lista vai do primeiro ao último)
      faixa.carros.forEach(function (carro, indice) {
        let alvo = velocidadeDesejada(faixa, carro.x);

        const daFrente = faixa.carros[indice - 1];
        if (daFrente) {
          const espaco = Math.abs(daFrente.x - carro.x);
          alvo = Math.min(alvo, Math.max(0, (espaco - 9) * 2.4));
        }

        carro.velocidade += (alvo - carro.velocidade) * Math.min(1, dt * 3);
        carro.x += faixa.sentido * carro.velocidade * dt;
      });

      // Remove os carros que já saíram da ponte
      faixa.carros = faixa.carros.filter(function (carro) {
        return carro.x > -40 && carro.x < largura + 40;
      });
    }
  }

  // Desenha um quadro. As posições da cena viram pixels com escalaX e escalaY.
  function desenhar() {
    pincel.setTransform(1, 0, 0, 1, 0, 0);
    pincel.clearRect(0, 0, canvas.width, canvas.height);

    const segundos = (performance.now() - criadaEm) / 1000;
    const visibilidade = movimentoReduzido ? 1 : Math.min(1, Math.max(0, (segundos - opcoes.atrasoEntrada) / 0.9));
    if (visibilidade === 0) {
      return;
    }

    const escala = Math.min(escalaX, escalaY);
    pincel.globalCompositeOperation = "lighter"; // luzes somam brilho
    pincel.lineCap = "round";

    // Ondas vermelhas pulsando nos gargalos marcados
    const fase = ((performance.now() / 1000) % 1.8) / 1.8;
    for (const anel of opcoes.aneis || []) {
      const ax = anel.x * escalaX;
      const ay = anel.y * escalaY;

      const brilho = pincel.createRadialGradient(ax, ay, 0, ax, ay, 34 * escala);
      brilho.addColorStop(0, `rgba(244, 63, 94, ${0.28 * visibilidade})`);
      brilho.addColorStop(1, "rgba(244, 63, 94, 0)");
      pincel.fillStyle = brilho;
      pincel.fillRect(ax - 34 * escala, ay - 34 * escala, 68 * escala, 68 * escala);

      pincel.beginPath();
      pincel.arc(ax, ay, (4 + fase * 20) * escala, 0, Math.PI * 2);
      pincel.strokeStyle = `rgba(251, 113, 133, ${(1 - fase) * 0.55 * visibilidade})`;
      pincel.lineWidth = 1.4 * escala;
      pincel.stroke();
    }

    // Carros: rastro + farol
    for (const faixa of faixas) {
      const tamanho = escala * faixa.tamanho;
      const forca = visibilidade * faixa.brilho;
      const y = faixa.y * escalaY;

      for (const carro of faixa.carros) {
        const [r, g, b] = corPelaVelocidade(carro.velocidade / vMax);
        const x = carro.x * escalaX;
        const cauda = x - faixa.sentido * (4 + carro.velocidade * 0.24) * escalaX;

        const rastro = pincel.createLinearGradient(cauda, 0, x, 0);
        rastro.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        rastro.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${0.95 * forca})`);
        pincel.strokeStyle = rastro;
        pincel.lineWidth = 2.6 * tamanho;
        pincel.beginPath();
        pincel.moveTo(cauda, y);
        pincel.lineTo(x, y);
        pincel.stroke();

        // Halo suave (mais leve para o navegador do que usar sombra)
        pincel.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.2 * forca})`;
        pincel.beginPath();
        pincel.arc(x, y, 6 * tamanho, 0, Math.PI * 2);
        pincel.fill();

        pincel.fillStyle = `rgba(255, 255, 255, ${0.9 * forca})`;
        pincel.beginPath();
        pincel.arc(x, y, 1.7 * tamanho, 0, Math.PI * 2);
        pincel.fill();
      }
    }

    pincel.globalCompositeOperation = "source-over";
  }

  // Ajusta o canvas ao tamanho que ele tem na tela (nítido em telas retina)
  function ajustar() {
    const densidade = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * densidade);
    canvas.height = Math.round(canvas.clientHeight * densidade);
    escalaX = (canvas.clientWidth / largura) * densidade;
    escalaY = opcoes.alturaCena ? (canvas.clientHeight / opcoes.alturaCena) * densidade : densidade;
    if (!rodando) {
      desenhar();
    }
  }

  // Laço da animação: roda uma vez por quadro da tela
  function quadro(agora) {
    if (!rodando) {
      return;
    }
    const dt = Math.min((agora - tempoAnterior) / 1000, 0.05);
    tempoAnterior = agora;
    atualizar(dt);
    desenhar();
    requestAnimationFrame(quadro);
  }

  function ligar() {
    if (rodando || !ativa || movimentoReduzido) {
      return;
    }
    rodando = true;
    tempoAnterior = performance.now();
    requestAnimationFrame(quadro);
  }

  function desligar() {
    rodando = false;
  }

  // "Adianta" a simulação para a ponte já começar com carros e fila
  for (let i = 0; i < 600; i++) {
    atualizar(1 / 30);
  }

  ajustar();
  window.addEventListener("resize", ajustar);

  // Só anima enquanto o canvas estiver visível na tela (economiza bateria).
  // Com "reduzir movimento", fica só a imagem parada, já com a fila formada.
  if (!movimentoReduzido) {
    if ("IntersectionObserver" in window) {
      observador = new IntersectionObserver(function (entradas) {
        if (entradas[0].isIntersecting) {
          ligar();
        } else {
          desligar();
        }
      });
      observador.observe(canvas);
    } else {
      ligar();
    }
  }

  return {
    parar: function () {
      ativa = false;
      desligar();
      window.removeEventListener("resize", ajustar);
      if (observador) {
        observador.disconnect();
      }
    }
  };
}

// Tráfego do desenho do topo. O canvas usa as mesmas medidas do SVG (600 x 210).
function iniciarTrafegoTopo() {
  criarCenaTrafego({
    canvas: document.getElementById("trafego"),
    larguraCena: 600,
    alturaCena: 210,
    velocidadeMaxima: 78,
    atrasoEntrada: 2.1, // espera a ponte terminar de ser desenhada
    faixas: [
      { y: 104.5, sentido: 1, tamanho: 1, brilho: 1, gargalos: [{ x: 455, forca: 0.86, alcance: 46 }] },
      { y: 115.5, sentido: -1, tamanho: 1, brilho: 1, gargalos: [{ x: 170, forca: 0.5, alcance: 40 }] }
    ],
    aneis: [{ x: 455, y: 104.5 }]
  });
}

// Tráfego do desenho da ponte selecionada.
// Os gargalos ficam nos mesmos lugares dos marcadores numerados, e cada
// nível segura o trânsito com uma força diferente (alto segura mais).
let cenaEsquema = null;

function iniciarTrafegoEsquema() {
  if (cenaEsquema) {
    cenaEsquema.parar();
    cenaEsquema = null;
  }

  const area = document.getElementById("detalhes-ponte");
  const canvas = area.querySelector(".esquema-trafego");
  if (!canvas) {
    return;
  }

  const gargalos = [];
  for (const marcador of area.querySelectorAll(".marcador")) {
    const posicao = parseFloat(marcador.style.getPropertyValue("--pos"));
    // Mesma conta do CSS do marcador: left = 9% + posicao * 0.82%
    gargalos.push({
      x: (9 + posicao * 0.82) * 6,
      forca: FORCA_DO_NIVEL[marcador.dataset.nivel] || 0,
      alcance: 38
    });
  }

  // Na faixa de trás o efeito é mais fraco (a fila do ponto crítico é na faixa da frente)
  const gargalosFaixaDeTras = gargalos.map(function (gargalo) {
    return { x: gargalo.x, forca: gargalo.forca * 0.55, alcance: gargalo.alcance };
  });

  cenaEsquema = criarCenaTrafego({
    canvas: canvas,
    larguraCena: 600,
    alturaCena: null, // a altura do desenho é fixa: o y é em pixels
    velocidadeMaxima: 80,
    atrasoEntrada: 0.9, // espera a pista "crescer" na tela
    faixas: [
      { y: 114, sentido: 1, tamanho: 1, brilho: 1, gargalos: gargalos },
      { y: 108.5, sentido: -1, tamanho: 0.75, brilho: 0.55, gargalos: gargalosFaixaDeTras }
    ]
  });
}


// -------------------------------------------------------------
// 2. DESTAQUE QUE DESLIZA NA LISTA DE PONTES
// -------------------------------------------------------------
// Em vez de o fundo azul "pular" de uma ponte para outra, um único
// fundo desliza até a ponte escolhida. No celular (lista que rola
// para os lados) fica o destaque normal, sem deslizar.
function iniciarDestaqueLista() {
  const painel = document.querySelector(".painel-pontes");
  const lista = document.getElementById("lista-pontes");
  const telaLarga = window.matchMedia("(min-width: 901px)");

  const destaque = document.createElement("div");
  destaque.className = "destaque-ponte";
  destaque.setAttribute("aria-hidden", "true");
  painel.appendChild(destaque);

  let estavaVisivel = false;

  // Soma as distâncias do elemento até o painel (sem contar animações)
  function posicaoNoPainel(elemento) {
    let x = 0;
    let y = 0;
    while (elemento && elemento !== painel) {
      x += elemento.offsetLeft;
      y += elemento.offsetTop;
      elemento = elemento.offsetParent;
    }
    return { x: x, y: y };
  }

  function posicionar() {
    const ativo = lista.querySelector(".botao-ponte.ativo");
    painel.classList.toggle("com-destaque", telaLarga.matches);

    if (!ativo || !telaLarga.matches) {
      destaque.classList.remove("visivel");
      estavaVisivel = false;
      return;
    }

    const posicao = posicaoNoPainel(ativo);

    // Na primeira vez ele só aparece no lugar, sem deslizar
    destaque.classList.toggle("sem-deslizar", !estavaVisivel);
    destaque.style.width = ativo.offsetWidth + "px";
    destaque.style.height = ativo.offsetHeight + "px";
    destaque.style.transform = `translate(${posicao.x}px, ${posicao.y - lista.scrollTop}px)`;
    destaque.classList.add("visivel");
    estavaVisivel = true;
  }

  // Atualiza quando a lista muda (ponte escolhida, filtro) ou a tela muda de tamanho
  new MutationObserver(posicionar).observe(lista, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class"]
  });
  window.addEventListener("resize", posicionar);
  posicionar();
}


// -------------------------------------------------------------
// 3. LUZ QUE SEGUE O MOUSE + INCLINAÇÃO 3D DO DESENHO DO TOPO
// -------------------------------------------------------------
function iniciarEfeitosMouse() {
  const luz = document.querySelector(".hero-luz");
  const palco = document.querySelector(".palco");
  let posicao = null;
  let agendado = false;

  function aplicar() {
    agendado = false;
    if (!posicao) {
      return;
    }
    const caixaHero = elementoHero.getBoundingClientRect();
    luz.style.transform = `translate(${posicao.x - caixaHero.left - 350}px, ${posicao.y - caixaHero.top - 350}px)`;

    // Inclina o desenho na direção do mouse (no máximo uns 10 graus)
    const caixaPalco = palco.getBoundingClientRect();
    const px = (posicao.x - (caixaPalco.left + caixaPalco.width / 2)) / caixaHero.width;
    const py = (posicao.y - (caixaPalco.top + caixaPalco.height / 2)) / caixaHero.height;
    palco.style.setProperty("--ry", (px * 22).toFixed(2) + "deg");
    palco.style.setProperty("--rx", (-py * 16).toFixed(2) + "deg");
  }

  elementoHero.addEventListener("pointermove", function (evento) {
    posicao = { x: evento.clientX, y: evento.clientY };
    elementoHero.classList.add("com-mouse");
    if (!agendado) {
      agendado = true;
      requestAnimationFrame(aplicar); // no máximo uma atualização por quadro
    }
  });

  elementoHero.addEventListener("pointerleave", function () {
    posicao = null;
    elementoHero.classList.remove("com-mouse");
    palco.style.setProperty("--rx", "0deg");
    palco.style.setProperty("--ry", "0deg");
  });
}


// -------------------------------------------------------------
// 4. PROFUNDIDADE AO ROLAR A PÁGINA
// -------------------------------------------------------------
// O conteúdo do topo sobe mais devagar e vai sumindo, e o fundo
// se move ainda mais devagar: dá sensação de camadas.
function iniciarProfundidade() {
  const conteudoHero = document.querySelector(".hero-conteudo");
  const fundoHero = document.querySelector(".hero-fundo");
  let agendado = false;

  function aplicar() {
    agendado = false;

    // No celular o topo é comprido e o desenho fica lá embaixo:
    // sem o efeito, para o desenho não sumir enquanto a pessoa rola.
    if (window.innerWidth <= 900) {
      conteudoHero.style.transform = "";
      conteudoHero.style.opacity = "";
      fundoHero.style.transform = "";
      return;
    }

    const progresso = Math.min(window.scrollY / elementoHero.offsetHeight, 1);
    conteudoHero.style.transform = `translateY(${progresso * 90}px)`;
    conteudoHero.style.opacity = String(1 - progresso * 0.9);
    fundoHero.style.transform = `translateY(${progresso * 160}px)`;
  }

  window.addEventListener("scroll", function () {
    if (!agendado) {
      agendado = true;
      requestAnimationFrame(aplicar);
    }
  }, { passive: true });
}


// -------------------------------------------------------------
// 5. BOTÃO MAGNÉTICO E BRILHO NOS CARTÕES DE NÚMEROS
// -------------------------------------------------------------
function iniciarBotaoMagnetico() {
  const botao = document.getElementById("botao-consultar");

  botao.addEventListener("pointermove", function (evento) {
    const caixa = botao.getBoundingClientRect();
    const dx = evento.clientX - (caixa.left + caixa.width / 2);
    const dy = evento.clientY - (caixa.top + caixa.height / 2);
    botao.style.setProperty("--mx", (dx * 0.22).toFixed(1) + "px");
    botao.style.setProperty("--my", (dy * 0.32).toFixed(1) + "px");
  });

  botao.addEventListener("pointerleave", function () {
    botao.style.setProperty("--mx", "0px");
    botao.style.setProperty("--my", "0px");
  });
}

function iniciarBrilhoCartoes() {
  for (const cartao of document.querySelectorAll(".estatistica")) {
    cartao.addEventListener("pointermove", function (evento) {
      const caixa = cartao.getBoundingClientRect();
      cartao.style.setProperty("--x", evento.clientX - caixa.left + "px");
      cartao.style.setProperty("--y", evento.clientY - caixa.top + "px");
    });
  }
}


// -------------------------------------------------------------
// Ao abrir a página
// -------------------------------------------------------------
iniciarTrafegoTopo();

// Toda vez que o app.js monta os detalhes de uma ponte, liga o tráfego do desenho
new MutationObserver(iniciarTrafegoEsquema).observe(document.getElementById("detalhes-ponte"), {
  childList: true
});

if (!movimentoReduzido) {
  iniciarDestaqueLista();
  iniciarProfundidade();

  if (telaComMouse) {
    iniciarEfeitosMouse();
    iniciarBotaoMagnetico();
    iniciarBrilhoCartoes();
  }
}
