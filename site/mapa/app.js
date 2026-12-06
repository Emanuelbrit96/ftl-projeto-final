const statusMapa = document.querySelector("#status");
const botaoVerTudo = document.querySelector("#ver-tudo");

async function iniciarMapa() {
  try {
    const resposta = await fetch("./dados/pref_bairros.geojson");
    if (!resposta.ok) {
      throw new Error(
        `Não foi possível carregar as regiões: HTTP ${resposta.status}`
      );
    }
    const dados = await resposta.json();

    const respostaIndicadores = await fetch("./dados/indicadores.json");
    if (!respostaIndicadores.ok) {
      throw new Error(
        `Erro ao carregar indicadores: HTTP ${respostaIndicadores.status}`
      );
    }
    const indicadores = await respostaIndicadores.json();
    const painelRegiao = document.querySelector("#painel-regiao");

const inteiro = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0
});

const decimal = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

// As caixas do topo resumem Salvador e não mudam com a seleção regional.
function preencherDestaquesMunicipais() {
  const recipiente = document.querySelector("#indicadores-destaque");
  if (!recipiente) return;

  const municipio = indicadores.municipio;
  if (!municipio?.esf) {
    throw new Error("Resumo municipal ausente. Atualize indicadores.json pelo Python.");
  }

  const destaques = [
    {
      valor: inteiro.format(municipio.pop_estimada),
      titulo: "Pessoas estimadas no recorte",
      nota: "População distribuída a partir do Censo 2022."
    },
    {
      valor: `${decimal.format(municipio.pct_ate_1333m)}%`,
      titulo: "A até aproximadamente 1,33 km",
      nota: "Da UBS ou USF mais próxima, pelo percurso modelado."
    },
    {
      valor: inteiro.format(municipio.total_unidades),
      titulo: "UBS e USF na análise de distância",
      nota: `${inteiro.format(municipio.qtd_ubs)} UBS e ` +
        `${inteiro.format(municipio.qtd_usf)} USF. Metadados de 2021.`
    },
    {
      valor: inteiro.format(municipio.esf.total_esf),
      titulo: "eSF candidatas no cadastro",
      nota: `CNES 10/2026: ${inteiro.format(municipio.esf.regionalizadas)} ` +
        `regionalizadas e ${inteiro.format(municipio.esf.sem_regiao)} pendentes.`
    }
  ];

  const caixas = destaques.map(item => {
    const caixa = document.createElement("article");
    caixa.className = "caixa-indicador";

    const valor = document.createElement("strong");
    valor.className = "valor-indicador";
    valor.textContent = item.valor;

    const titulo = document.createElement("h3");
    titulo.textContent = item.titulo;

    const nota = document.createElement("p");
    nota.textContent = item.nota;

    caixa.append(valor, titulo, nota);
    return caixa;
  });

  recipiente.replaceChildren(...caixas);
}

preencherDestaquesMunicipais();

function criarSecao(titulo, campos) {
  const secao = document.createElement("section");
  secao.className = "secao-indicadores";

  const cabecalho = document.createElement("h3");
  cabecalho.textContent = titulo;

  const lista = document.createElement("dl");

  for (const [rotulo, valor] of campos) {
    const termo = document.createElement("dt");
    termo.textContent = rotulo;

    const descricao = document.createElement("dd");
    descricao.textContent = valor;

    lista.append(termo, descricao);
  }

  secao.append(cabecalho, lista);
  return secao;
}

function mostrarPainel(registro, nome, municipal = false) {
  const titulo = document.createElement("h2");
  titulo.textContent = nome;

  const territorio = [
    ["População estimada", inteiro.format(registro.pop_estimada)],
    ["Bairros", inteiro.format(registro.qtd_bairros)]
  ];

  if (municipal) {
    territorio.push([
      "Prefeituras-Bairro",
      inteiro.format(registro.qtd_prefeituras_bairro)
    ]);
  }

  const unidades = [
    ["UBS", inteiro.format(registro.qtd_ubs)],
    ["USF", inteiro.format(registro.qtd_usf)],
    ["Total de unidades", inteiro.format(registro.total_unidades)],
    [
      "Unidades por 10 mil habitantes",
      decimal.format(registro.unidades_por_10_mil)
    ]
  ];

  const proximidade = [
    ["População a até 1 km", `${decimal.format(registro.pct_ate_1km)}%`],
    [
      "População a até ≈ 1,33 km",
      `${decimal.format(registro.pct_ate_1333m)}%`
    ],
    [
      "Sem rota no modelo",
      `${inteiro.format(registro.pop_sem_rota)} pessoas estimadas ` +
      `(${decimal.format(registro.pct_sem_rota)}%)`
    ]
  ];

  if (!municipal) {
    proximidade.unshift(
      ["Distância mediana", `${inteiro.format(registro.mediana_m)} m`],
      ["P90 da distância", `${inteiro.format(registro.p90_m)} m`]
    );
  }

  const equipes = [
    [
      municipal ? "eSF candidatas no município" : "eSF regionalizadas",
      inteiro.format(registro.esf.total_esf)
    ],
    [
      "eSF por 10 mil habitantes",
      decimal.format(registro.esf.esf_por_10_mil)
    ],
    [
      "População estimada por eSF",
      inteiro.format(registro.esf.pop_estimada_por_esf)
    ]
  ];

  if (municipal) {
    equipes.push(
      ["eSF regionalizadas", inteiro.format(registro.esf.regionalizadas)],
      ["eSF sem região", inteiro.format(registro.esf.sem_regiao)]
    );
  } else {
    equipes.push([
      "Estabelecimentos com eSF",
      inteiro.format(registro.esf.estabelecimentos_com_esf)
    ]);
  }

  const secaoEquipes = criarSecao(
    "Equipes de Saúde da Família — CNES 10/2026",
    equipes
  );

  const avisoEquipes = document.createElement("p");
  avisoEquipes.className = "aviso-indicador";
  avisoEquipes.textContent =
    "Cadastro não comprova atendimento efetivo. " +
    "Nove equipes permanecem sem região e não entram nos totais regionais.";
  secaoEquipes.append(avisoEquipes);

  const elementos = [
    titulo,
    criarSecao("Território e população", territorio),
    criarSecao("Unidades na camada municipal — metadados de 2021", unidades),
    criarSecao("Proximidade espacial estimada", proximidade),
    secaoEquipes
  ];

  if (!municipal) {
    elementos.push(criarSecao("Rendimento exploratório", [
      [
        "Rendimento setorial ponderado — aproximado",
        moeda.format(registro.rendimento_setorial_ponderado_rs)
      ]
    ]));
  }

  const notas = document.createElement("details");
  const resumo = document.createElement("summary");
  resumo.textContent = "Como interpretar estes indicadores";
  notas.append(resumo);

  const explicacoes = [
    indicadores.metadados.aviso_populacao,
    indicadores.metadados.aviso_distancias,
    indicadores.metadados.aviso_unidades,
    indicadores.metadados.aviso_esf,
    indicadores.metadados.aviso_esf_pendencias,
    indicadores.metadados.aviso_esf_razoes
  ];

  if (!municipal) {
    explicacoes.push(
      "O P90 é a distância até a qual se encontra pelo menos " +
      "90% da população estimada com rota.",
      indicadores.metadados.aviso_percentis,
      indicadores.metadados.aviso_rendimento
    );
  }

  for (const texto of explicacoes) {
    const paragrafo = document.createElement("p");
    paragrafo.textContent = texto;
    notas.append(paragrafo);
  }

  elementos.push(notas);
  painelRegiao.replaceChildren(...elementos);
  painelRegiao.scrollTop = 0;
}

function mostrarRegiao(feature) {
  const registro = indicadores.regioes[feature.properties.cod_pbr];

  if (!registro) {
    throw new Error(
      `Região sem indicadores: ${feature.properties.cod_pbr}`
    );
  }

  mostrarPainel(registro, feature.properties.nome);
}

function mostrarMunicipio() {
  mostrarPainel(
    indicadores.municipio,
    "Salvador — recorte analisado",
    true
  );
}

   const mapa = L.map("mapa", { maxZoom: 19 });

        mapa.createPane("unidades");
        mapa.getPane("unidades").style.zIndex = "450";

        mapa.createPane("localizacoesEmRevisao");
        mapa.getPane("localizacoesEmRevisao").style.zIndex = "610";

        mapa.createPane("bairros");
        mapa.getPane("bairros").style.zIndex = "425";

        // Novo: nomes das Prefeituras-Bairro.
        mapa.createPane("rotulos");
        mapa.getPane("rotulos").style.zIndex = "430";
        mapa.getPane("rotulos").style.pointerEvents = "none";

    mapa.attributionControl.addAttribution(
      "Limites: Salvador Dados / FMLF"
    );


    const faixasProximidade = [
      { limite: 70, cor: "#eff3ff", rotulo: "Abaixo de 70%" },
      { limite: 80, cor: "#bdd7e7", rotulo: "De 70% até < 80%" },
      { limite: 90, cor: "#6baed6", rotulo: "De 80% até < 90%" },
      { limite: Infinity, cor: "#2171b5", rotulo: "De 90% a 100%" }
    ];

    function corProximidade(percentual) {
      if (
        !Number.isFinite(percentual) ||
        percentual < 0 ||
        percentual > 100
      ) {
        return "#cccccc";
      }

      return faixasProximidade.find(
        faixa => percentual < faixa.limite
      ).cor;
    }

    function estiloPadrao(feature) {
      const registro = indicadores.regioes[feature.properties.cod_pbr];

      return {
        color: "#465460",
        weight: 1.5,
        fillColor: corProximidade(registro?.pct_ate_1333m),
        fillOpacity: 0.8
      };
    }

    const regioes = L.geoJSON(dados, {
      style: estiloPadrao,

      onEachFeature(feature, camada) {
        const nome = document.createElement("span");

            // Remove somente o prefixo "Prefeitura-bairro ... - ".
            const nomeCurto = feature.properties.nome.split(" - ").slice(1).join(" - ");
            nome.textContent = nomeCurto || feature.properties.nome;

            camada.bindTooltip(nome, {
              permanent: false,
              sticky: true,
              direction: "top",
              offset: [0, -10],
              pane: "rotulos",
              interactive: false
        });

        camada.on("click", () => {
          regioes.resetStyle();

          camada.setStyle({
            color: "#9b4817",
            weight: 3
          });

          camada.bringToFront();
          mapa.fitBounds(camada.getBounds(), {
            padding: [24, 24]
          });

          statusMapa.textContent = feature.properties.nome;
          mostrarRegiao(feature);
        });
      }
    }).addTo(mapa);

    const legendaProximidade = L.control({
      position: "bottomright"
    });

    legendaProximidade.onAdd = function () {
      const caixa = L.DomUtil.create("div", "legenda-proximidade");

      const titulo = document.createElement("strong");
      titulo.textContent = "Moradores estimados próximos de UBS/USF (%)";
     
      caixa.append(titulo);

      for (const faixa of faixasProximidade) {
        const linha = document.createElement("div");
        linha.className = "item-legenda";

        const amostra = document.createElement("span");
        amostra.className = "amostra-proximidade";
        amostra.style.backgroundColor = faixa.cor;

        const texto = document.createElement("span");
        texto.textContent = faixa.rotulo;

        linha.append(amostra, texto);
        caixa.append(linha);
      }

      const aviso = document.createElement("p");

      aviso.textContent =
        "Até aproximadamente 1,33 km pela rede de pedestres. " +
        "Quanto mais escuro, maior o percentual. " +
        "Proximidade não garante atendimento.";

      caixa.append(aviso);

      L.DomEvent.disableClickPropagation(caixa);
      L.DomEvent.disableScrollPropagation(caixa);

      return caixa;
    };

    legendaProximidade.addTo(mapa);


    function verTudo() {
    regioes.resetStyle();
    mapa.closePopup();
    mapa.fitBounds(regioes.getBounds(), {
    padding: [24, 24]
    });

  statusMapa.textContent =
    "Visão municipal. Clique em uma Prefeitura-Bairro para detalhar.";

  mostrarMunicipio();
}

    botaoVerTudo.addEventListener("click", verTudo);
    botaoVerTudo.disabled = false;
    verTudo();

    const respostaUnidades = await fetch("./dados/unidades_saude.geojson");
    if (!respostaUnidades.ok) {
      throw new Error(
        `Erro ao carregar unidades: HTTP ${respostaUnidades.status}`
      );
    }
    const dadosUnidades = await respostaUnidades.json();

    const nomesRegioes = new Map(
      dados.features.map(feature => [
        feature.properties.cod_pbr,
        feature.properties.nome
      ])
    );

    const gruposUnidades = {
      UBS: L.layerGroup(),
      USF: L.layerGroup()
    };

    const coresUnidades = {
      UBS: "#174a7e",
      USF: "#982b5c"
    };
    function raioUnidade() {
        const zoom = mapa.getZoom();

        if (zoom <= 11) return 4;
        if (zoom <= 12) return 5;
        if (zoom <= 13) return 6;
        if (zoom <= 14) return 7;
        return 9;
    }
    function iconeUnidade(tipo) {
        const tamanho = 2 * raioUnidade() + 4;
        const categoria = tipo.trim().toLowerCase();

        return L.divIcon({
            className: "marcador-saude",
            html: `<span class="simbolo-saude simbolo-${categoria}"></span>`,
            iconSize: [tamanho, tamanho],
            iconAnchor: [tamanho / 2, tamanho / 2],
            popupAnchor: [0, -tamanho / 2]
        });
    }

    for (const feature of dadosUnidades.features) {
      const unidade = feature.properties;

      if (!gruposUnidades[unidade.tipo]) {
        throw new Error(
          `Tipo de unidade inesperado: ${unidade.tipo}`
        );
      }

      const [longitude, latitude] = feature.geometry.coordinates;

      const marcador = L.marker([latitude, longitude], {
            pane: "unidades",
            icon: iconeUnidade(unidade.tipo),
            title: `${unidade.tipo} — ${unidade.nome}`,
            riseOnHover: true,
            bubblingMouseEvents: false
      });

      const popup = document.createElement("div");
      const nome = document.createElement("strong");
      nome.textContent = unidade.nome;
      popup.append(nome);

      const informacoes = [
        `Tipo: ${unidade.tipo}`,
        nomesRegioes.get(unidade.cod_pbr) ?? "Região não identificada",
        indicadores.metadados.aviso_unidades
      ];

      for (const texto of informacoes) {
        const paragrafo = document.createElement("p");
        paragrafo.textContent = texto;
        popup.append(paragrafo);
      }

      marcador.bindPopup(popup);
      marcador.addTo(gruposUnidades[unidade.tipo]);
    }
    
    mapa.on("zoomend", () => {
        for (const [tipo, grupo] of Object.entries(gruposUnidades)) {
        grupo.eachLayer(marcador => {
        marcador.setIcon(iconeUnidade(tipo));
        });
  }
    });


    const controleCamadas = L.control.layers(
        null,
        {
            "UBS — azul": gruposUnidades.UBS,
            "USF — roxo": gruposUnidades.USF
        },
        { collapsed: false }
    ).addTo(mapa);

    void carregarLocalizacoesEmRevisao(controleCamadas);

    const respostaBairros = await fetch("./dados/bairros.geojson");
    if (!respostaBairros.ok) {
        throw new Error(
            `Erro ao carregar bairros: HTTP ${respostaBairros.status}`
        );
        }
    const dadosBairros = await respostaBairros.json();

    const camadaBairros = L.geoJSON(dadosBairros, {
        pane: "bairros",
        style: {
            color: "#555555",
            weight: 1,
            fillOpacity: 0,
            dashArray: "3 3"
        },

        onEachFeature(feature, camada) {
            const bairro = feature.properties;
            const popup = document.createElement("div");

            const titulo = document.createElement("strong");
            titulo.textContent = bairro.nome;
            popup.append(titulo);

            for (const texto of [
            nomesRegioes.get(bairro.cod_pbr) ?? "Região não identificada",
            indicadores.metadados.aviso_bairros
            ]) {
            const paragrafo = document.createElement("p");
            paragrafo.textContent = texto;
            popup.append(paragrafo);
            }

            camada.bindPopup(popup);
        }
    });

        // Registra no controle, sem ativar a camada inicialmente.
        controleCamadas.addOverlay(camadaBairros, "Limites dos bairros");

        const respostaSedes = await fetch("./dados/sedes_prefeituras.geojson");
        if (!respostaSedes.ok) {
        throw new Error(
            `Erro ao carregar sedes: HTTP ${respostaSedes.status}`
        );
        }
        const dadosSedes = await respostaSedes.json();

        function criarIconeSede() {
        const tamanho = 3 * raioUnidade() + 4;

        return L.divIcon({
            className: "marcador-sede",
            html: `
            <div class="simbolo-sede" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="1.8">
                <path d="M3 9 12 4l9 5H3Z"/>
                <path d="M5 10v9m5-9v9m4-9v9m5-9v9M3 20h18"/>
                </svg>
            </div>
            `,
            iconSize: [tamanho, tamanho],
            iconAnchor: [tamanho / 2, tamanho / 2],
            popupAnchor: [0, -tamanho / 2]
        });
        }

        const camadaSedes = L.geoJSON(dadosSedes, {
        pointToLayer(feature, latlng) {
            return L.marker(latlng, {
            icon: criarIconeSede(),
            title: feature.properties.nome,
            riseOnHover: true
            });
        },

        onEachFeature(feature, camada) {
            const sede = feature.properties;
            const popup = document.createElement("div");

            const titulo = document.createElement("strong");
            titulo.textContent = sede.nome;
            popup.append(titulo);

            const campos = [
            ["Logradouro", sede.logradouro],
            ["Número informado", sede.numero],
            ["Complemento", sede.complemento],
            ["Bairro", sede.bairro],
            ["Observação", sede.observacao],
            ["Fonte", sede.fonte]
            ];

            for (const [rotulo, valor] of campos) {
            if (!valor) continue;

            const paragrafo = document.createElement("p");
            paragrafo.textContent = `${rotulo}: ${valor}`;
            popup.append(paragrafo);
            }

            camada.bindPopup(popup);
        }
        });

        // Disponibiliza o filtro; as sedes começam desativadas.
        controleCamadas.addOverlay(
        camadaSedes,
        "Sedes das Prefeituras-Bairro"
        );
        
        const legendaIcones = L.control({ position: "bottomleft" });
        legendaIcones.onAdd = function () {
        const caixa = L.DomUtil.create("div", "legenda-icones");

        caixa.innerHTML = `
            <strong>Símbolos</strong>

            <div class="item-legenda">
            <span class="simbolo-saude simbolo-ubs" aria-hidden="true"></span>
            <span>UBS — Unidade Básica de Saúde</span>
            </div>

            <div class="item-legenda">
            <span class="simbolo-saude simbolo-usf" aria-hidden="true"></span>
            <span>USF — Unidade de Saúde da Família</span>
            </div>

            <div class="item-legenda">
            <span class="simbolo-revisao" aria-hidden="true"></span>
            <span>Localização em revisão</span>
            </div>

            <div class="item-legenda">
            <span class="simbolo-sede" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="1.8">
                <path d="M3 9 12 4l9 5H3Z"/>
                <path d="M5 10v9m5-9v9m4-9v9m5-9v9M3 20h18"/>
                </svg>
            </span>
            <span>Sede da Prefeitura-Bairro</span>
            </div>
        `;

        L.DomEvent.disableClickPropagation(caixa);
        L.DomEvent.disableScrollPropagation(caixa);

        return caixa;
        };

        legendaIcones.addTo(mapa);


        mapa.on("zoomend", () => {
        camadaSedes.eachLayer(marcador => {
            marcador.setIcon(criarIconeSede());
        });
        });

  } catch (erro) {
    console.error(erro);
    statusMapa.textContent =
      `Erro ao abrir o mapa: ${erro.message}`;
  }
}

async function carregarLocalizacoesEmRevisao(controleCamadas) {
  try {
    const resposta = await fetch("./dados/localizacoes_em_revisao.geojson");
    if (!resposta.ok) {
      throw new Error(`HTTP ${resposta.status}`);
    }
    const propostas = await resposta.json();
    const icone = L.divIcon({
      className: "marcador-revisao",
      html: '<span class="simbolo-revisao" aria-hidden="true"></span>',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      popupAnchor: [0, -10]
    });
    const localizacoesEmRevisao = L.geoJSON(propostas, {
      pointToLayer(feature, latlng) {
        return L.marker(latlng, {
          pane: "localizacoesEmRevisao",
          icon: icone,
          title: `Localização em revisão: ${feature.properties.nome}`
        });
      },
      onEachFeature(feature, marcador) {
        const ponto = feature.properties;
        const popup = document.createElement("div");
        const nome = document.createElement("strong");
        nome.textContent = ponto.nome;
        popup.append(nome);
        for (const texto of [
          `CNES: ${ponto.codigo_cnes}`,
          `Tipo cadastral provisório: ${ponto.tipo_provisorio}`,
          `Prefeitura-Bairro: ${ponto.prefeitura_bairro}`,
          "Localização proposta por conferência manual do usuário no Google Maps. " +
            "Este ponto não foi utilizado nos cálculos de distância e proximidade apresentados."
        ]) {
          const linha = document.createElement("p");
          linha.textContent = texto;
          popup.append(linha);
        }
        marcador.bindPopup(popup);
      }
    });
    controleCamadas.addOverlay(
      localizacoesEmRevisao,
      "Localizações em revisão — não usadas nos cálculos"
    );
  } catch (erro) {
    console.error("Erro ao carregar localizações em revisão:", erro);
    document.getElementById("status-revisao").hidden = false;
  }
}

iniciarMapa();
