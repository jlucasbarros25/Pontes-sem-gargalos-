// =============================================================
// DADOS DO SISTEMA
// =============================================================
// ATENÇÃO: todos os dados abaixo são SIMULADOS e servem apenas como
// exemplo para demonstração. Não são informações reais de trânsito
// nem dados em tempo real (RN05 e RN07).
//
// Os dados ficam guardados aqui mesmo, no código do projeto, sem banco
// de dados (decisão registrada na Entrega 1, parte 7).
//
// Formato de cada item:
//
//   Ponte
//     id:             identificador único (sem espaços)
//     nome:           nome da ponte
//     regiao:         os dois bairros que a ponte liga, separados por " e "
//     descricao:      texto curto sobre a ponte
//     pontosCriticos: lista de pontos críticos (pode ser vazia)
//
//   Ponto crítico (RN02: sempre dentro de uma ponte)
//     id, nome
//     localizacao:    onde fica o ponto (RN04)
//     descricao:      o que acontece ali (RN04)
//     nivel:          "baixo", "medio" ou "alto" (RN03)
//     posicao:        onde o ponto fica no desenho da ponte, de 0 a 100
//                       (0 = começo da ponte, 50 = meio, 100 = fim)
//     rotas:          lista de rotas alternativas (pode ser vazia, RN06)
//
//   Rota alternativa
//     id, origem, destino
//     descricao:      descrição do trajeto
//
// Para cadastrar uma nova ponte, basta copiar um dos objetos abaixo,
// colar no final da lista e trocar as informações.
// =============================================================

const PONTES = [
  {
    id: "duarte-coelho",
    nome: "Ponte Duarte Coelho",
    regiao: "Boa Vista e Santo Antônio",
    descricao: "Liga a Av. Conde da Boa Vista à Av. Guararapes, no centro do Recife.",
    pontosCriticos: [
      {
        id: "dc-1",
        posicao: 85,
        nome: "Saída para a Av. Guararapes",
        localizacao: "Cabeceira do lado de Santo Antônio, na entrada da Av. Guararapes.",
        descricao: "Fila de ônibus e carros na conversão para a Av. Guararapes nos horários de pico da manhã.",
        nivel: "alto",
        rotas: [
          {
            id: "dc-1-r1",
            origem: "Av. Conde da Boa Vista",
            destino: "Bairro de Santo Antônio",
            descricao: "Seguir pela Rua da Aurora e atravessar o rio pela Ponte Princesa Isabel."
          }
        ]
      },
      {
        id: "dc-2",
        posicao: 15,
        nome: "Acesso pela Av. Conde da Boa Vista",
        localizacao: "Cabeceira do lado da Boa Vista, no cruzamento com a Rua da Aurora.",
        descricao: "Lentidão causada pelo semáforo do cruzamento e pelas paradas de ônibus próximas.",
        nivel: "medio",
        rotas: [] // sem rota cadastrada: o sistema deve avisar (CA08)
      }
    ]
  },
  {
    id: "princesa-isabel",
    nome: "Ponte Princesa Isabel",
    regiao: "Boa Vista e Santo Antônio",
    descricao: "Liga a Rua da Aurora à região da Praça da República.",
    pontosCriticos: [
      {
        id: "pi-1",
        posicao: 15,
        nome: "Cruzamento com a Rua da Aurora",
        localizacao: "Cabeceira do lado da Boa Vista.",
        descricao: "Acúmulo de veículos vindos da Rua da Aurora no fim da tarde.",
        nivel: "medio",
        rotas: [
          {
            id: "pi-1-r1",
            origem: "Rua da Aurora",
            destino: "Bairro de Santo Antônio",
            descricao: "Seguir pela Rua da Aurora até a Ponte Duarte Coelho e atravessar em direção à Av. Guararapes."
          }
        ]
      },
      {
        id: "pi-2",
        posicao: 85,
        nome: "Chegada à Praça da República",
        localizacao: "Cabeceira do lado de Santo Antônio.",
        descricao: "Fluxo um pouco mais lento apenas em dias de eventos na região.",
        nivel: "baixo",
        rotas: [
          {
            id: "pi-2-r1",
            origem: "Boa Vista",
            destino: "Bairro de Santo Antônio",
            descricao: "Usar a Ponte Duarte Coelho e seguir pela Av. Guararapes."
          }
        ]
      }
    ]
  },
  {
    id: "mauricio-de-nassau",
    nome: "Ponte Maurício de Nassau",
    regiao: "Bairro do Recife e Santo Antônio",
    descricao: "Liga o Bairro do Recife ao bairro de Santo Antônio.",
    pontosCriticos: [
      {
        id: "mn-1",
        posicao: 15,
        nome: "Saída do Bairro do Recife",
        localizacao: "Cabeceira do lado do Bairro do Recife, na Av. Marquês de Olinda.",
        descricao: "Retenção no fim da tarde com muitos veículos saindo do Bairro do Recife ao mesmo tempo.",
        nivel: "alto",
        rotas: [
          {
            id: "mn-1-r1",
            origem: "Bairro do Recife",
            destino: "Bairro de Santo Antônio",
            descricao: "Sair do Bairro do Recife pela Ponte Buarque de Macedo."
          },
          {
            id: "mn-1-r2",
            origem: "Bairro do Recife",
            destino: "Bairro de São José",
            descricao: "Seguir até a Ponte Giratória e atravessar em direção ao Cais de Santa Rita."
          }
        ]
      },
      {
        id: "mn-2",
        posicao: 85,
        nome: "Chegada em Santo Antônio",
        localizacao: "Cabeceira do lado de Santo Antônio.",
        descricao: "Semáforo e travessia de pedestres reduzem a velocidade do fluxo.",
        nivel: "medio",
        rotas: []
      }
    ]
  },
  {
    id: "giratoria",
    nome: "Ponte Giratória",
    regiao: "Bairro do Recife e São José",
    descricao: "Liga o Bairro do Recife ao bairro de São José, perto do Cais de Santa Rita.",
    pontosCriticos: [
      {
        id: "gi-1",
        posicao: 82,
        nome: "Acesso pelo Cais de Santa Rita",
        localizacao: "Cabeceira do lado de São José.",
        descricao: "Concentração de ônibus e caminhões em direção à Zona Sul.",
        nivel: "alto",
        rotas: [
          {
            id: "gi-1-r1",
            origem: "Bairro do Recife",
            destino: "Zona Sul",
            descricao: "Atravessar pela Ponte Maurício de Nassau e seguir pela Av. Dantas Barreto."
          }
        ]
      }
    ]
  },
  {
    id: "paulo-guerra",
    nome: "Ponte Governador Paulo Guerra",
    regiao: "Pina e Cabanga",
    descricao: "Uma das principais ligações entre a Zona Sul (Pina e Boa Viagem) e o centro.",
    pontosCriticos: [
      {
        id: "pg-1",
        posicao: 15,
        nome: "Saída do Pina",
        localizacao: "Cabeceira do lado do Pina, na Av. Herculano Bandeira.",
        descricao: "Fluxo intenso da Zona Sul em direção ao centro nas manhãs de dias úteis.",
        nivel: "alto",
        rotas: [
          {
            id: "pg-1-r1",
            origem: "Boa Viagem",
            destino: "Centro do Recife",
            descricao: "Seguir pela Av. Mascarenhas de Morais até Afogados e entrar no centro por lá."
          }
        ]
      },
      {
        id: "pg-2",
        posicao: 85,
        nome: "Chegada ao Cabanga",
        localizacao: "Cabeceira do lado do Cabanga.",
        descricao: "Afunilamento na entrada da Av. Sul.",
        nivel: "medio",
        rotas: []
      }
    ]
  },
  {
    id: "limoeiro",
    nome: "Ponte do Limoeiro",
    regiao: "Bairro do Recife e Santo Amaro",
    descricao: "Liga o Bairro do Recife a Santo Amaro, no caminho para Olinda.",
    pontosCriticos: [] // sem pontos críticos: o sistema deve avisar (RF07)
  }
];
