// ========================================
// 🗺️ NavegaFácil - JavaScript Completo
// ========================================

// ========================================
// GUIA DE VOZ
// ========================================
class GuiaVoz {
  constructor() {
    this.synth = window.speechSynthesis;
    this.voz = null;
    this.carregarVoz();
  }

  carregarVoz() {
    const setVoz = () => {
      const vozes = this.synth.getVoices();
      this.voz = vozes.find(v => v.lang.includes('pt-BR')) || vozes[0];
    };
    setVoz();
    this.synth.onvoiceschanged = setVoz;
  }

  falar(texto) {
    this.synth.cancel();
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR';
    fala.rate = 0.9;
    if (this.voz) fala.voice = this.voz;
    this.synth.speak(fala);
  }

  parar() {
    this.synth.cancel();
  }
}

// ========================================
// TEMA AUTOMÁTICO
// ========================================
class TemaAutomatico {
  constructor() {
    this.toggle = document.getElementById('theme-toggle');
    this.root = document.documentElement;
    this.modoManual = false;
    this.init();
  }

  init() {
    const temaManual = localStorage.getItem('tema-manual');
    
    if (temaManual) {
      this.modoManual = true;
      this.aplicarTema(localStorage.getItem('tema'));
    } else {
      this.aplicarTemaPorHorario();
    }
    
    this.configurarToggle();
    
    setInterval(() => {
      if (!this.modoManual) {
        this.aplicarTemaPorHorario();
      }
    }, 60000);
  }

  aplicarTemaPorHorario() {
    const hora = new Date().getHours();
    const ehNoite = hora >= 18 || hora < 6;
    this.aplicarTema(ehNoite ? 'dark' : 'light');
    console.log(`🕐 ${hora}h - Tema: ${ehNoite ? '🌙 escuro' : '☀️ claro'}`);
  }

  aplicarTema(tema) {
    if (tema === 'dark') {
      this.root.setAttribute('data-theme', 'dark');
    } else {
      this.root.removeAttribute('data-theme');
    }
  }

  configurarToggle() {
    if (!this.toggle) return;
    
    this.toggle.addEventListener('click', () => {
      this.modoManual = true;
      const temaAtual = this.root.getAttribute('data-theme');
      const novoTema = temaAtual === 'dark' ? 'light' : 'dark';
      
      this.aplicarTema(novoTema);
      localStorage.setItem('tema', novoTema);
      localStorage.setItem('tema-manual', 'true');
      console.log(`🎨 Tema manual: ${novoTema}`);
    });
  }
}

// ========================================
// MAPA COM ROTA REAL
// ========================================
class Mapa {
  constructor() {
    this.mapa = null;
    this.marcadorUsuario = null;
    this.marcadorDestino = null;
    this.rotaLayer = null;
    this.posicaoAtual = null;
    this.iniciar();
  }

  iniciar() {
    const posicaoPadrao = [-22.7556, -43.4603]; // Nova Iguaçu
    
    this.mapa = L.map('mapa', {
      zoomControl: false
    }).setView(posicaoPadrao, 13);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19
    }).addTo(this.mapa);
    
    L.control.zoom({ position: 'bottomright' }).addTo(this.mapa);
    
    this.pegarLocalizacao();
    this.configurarControles();
    
    setTimeout(() => this.mapa.invalidateSize(), 200);
    console.log('✅ Mapa carregado!');
  }

  configurarControles() {
    document.getElementById('btn-centralizar')?.addEventListener('click', () => this.centralizar());
    document.getElementById('btn-zoom-in')?.addEventListener('click', () => this.mapa.zoomIn());
    document.getElementById('btn-zoom-out')?.addEventListener('click', () => this.mapa.zoomOut());
  }

  centralizar() {
    if (this.posicaoAtual) {
      this.mapa.setView(this.posicaoAtual, 16);
      this.marcadorUsuario?.openPopup();
    } else {
      alert('Localização não disponível');
    }
  }
pegarLocalizacao() {
  if (!navigator.geolocation) {
    console.warn('Geolocalização não suportada');
    return;
  }
  
  // Mostra feedback ao usuário
  console.log('📍 Buscando localização...');
  
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      this.posicaoAtual = [pos.coords.latitude, pos.coords.longitude];
      this.mapa.setView(this.posicaoAtual, 15);
      
      const iconeUsuario = L.divIcon({
        html: `<div style="
          background: #3182ce;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "></div>`,
        className: 'marcador-usuario',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });
      
      this.marcadorUsuario = L.marker(this.posicaoAtual, { icon: iconeUsuario })
        .addTo(this.mapa)
        .bindPopup('📍 Você está aqui!')
        .openPopup();
        
      console.log('✅ Localização obtida:', this.posicaoAtual);
    },
    (erro) => {
      console.warn('⚠️ Erro na localização:', erro.message);
      
      // Usa localização padrão (Nova Iguaçu) se falhar
      this.posicaoAtual = [-22.7556, -43.4603];
      this.mapa.setView(this.posicaoAtual, 13);
      
      console.log('📍 Usando localização padrão');
    },
    {
      enableHighAccuracy: false,  // Muda para false (mais rápido)
      timeout: 30000,             // Aumenta para 30 segundos
      maximumAge: 300000          // Aceita localização em cache de até 5 min
    }
  );
}
    async irPara(endereco) {
    try {
      const coordenadas = await this.geocodificar(endereco);
      if (!coordenadas) return null;
      
      const { destino, nomeCompleto } = coordenadas;
      
      // Remove marcador anterior
      if (this.marcadorDestino) {
        this.mapa.removeLayer(this.marcadorDestino);
      }
      
      // Remove rota anterior
      if (this.rotaLayer) {
        this.mapa.removeLayer(this.rotaLayer);
      }
      
      // Marcador do destino
      const iconeDestino = L.divIcon({
        html: `<div style="
          background: #e53e3e;
          width: 24px;
          height: 24px;
          border-radius: 50% 50% 50% 0;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          transform: rotate(-45deg);
        "></div>`,
        className: 'marcador-destino',
        iconSize: [24, 24],
        iconAnchor: [12, 24]
      });
      
      this.marcadorDestino = L.marker(destino, { icon: iconeDestino })
        .addTo(this.mapa)
        .bindPopup(`🏁 ${nomeCompleto.split(',')[0]}`)
        .openPopup();
      
      // Calcula rota real
      if (this.posicaoAtual) {
        const rota = await this.calcularRota(this.posicaoAtual, destino);
        
        if (rota) {
          this.desenharRota(rota.geometria);
          
          return {
            nome: nomeCompleto,
            distancia: rota.distancia,
            tempo: rota.tempo,
            instrucoes: rota.instrucoes
          };
        }
      }
      
      // Sem localização, apenas mostra o destino
      this.mapa.setView(destino, 15);
      return { nome: nomeCompleto, distancia: '--', tempo: '--', instrucoes: [] };
      
    } catch (erro) {
      console.error('Erro ao buscar destino:', erro);
      alert('Erro ao buscar endereço. Tente novamente.');
      return null;
    }
  }

  async geocodificar(endereco) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(endereco)}&limit=1&countrycodes=br`;
    
    const resp = await fetch(url, {
      headers: { 'Accept-Language': 'pt-BR' }
    });
    
    const dados = await resp.json();
    
    if (dados.length === 0) {
      alert('Endereço não encontrado. Tente ser mais específico.');
      return null;
    }
    
    return {
      destino: [parseFloat(dados[0].lat), parseFloat(dados[0].lon)],
      nomeCompleto: dados[0].display_name
    };
  }

  async calcularRota(origem, destino) {
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${origem[1]},${origem[0]};${destino[1]},${destino[0]}?overview=full&geometries=geojson&steps=true`;
      
      const resp = await fetch(url);
      const dados = await resp.json();
      
      if (dados.code !== 'Ok' || !dados.routes?.length) {
        console.warn('Rota não encontrada');
        return null;
      }
      
      const rota = dados.routes[0];
      const leg = rota.legs[0];
      
      // Traduz instruções
      const instrucoes = leg.steps.map(step => {
        return this.traduzirInstrucao(step.maneuver.type, step.maneuver.modifier, step.name);
      }).filter(i => i);
      
      return {
        distancia: (rota.distance / 1000).toFixed(1),
        tempo: Math.round(rota.duration / 60),
        geometria: rota.geometry.coordinates,
        instrucoes: instrucoes
      };
      
    } catch (erro) {
      console.error('Erro ao calcular rota:', erro);
      return null;
    }
  }

  traduzirInstrucao(tipo, modificador, rua) {
    const ruaNome = rua || 'a via';
    
    const tipos = {
      'depart': `Siga em frente na ${ruaNome}`,
      'arrive': `Você chegou ao destino`,
      'turn': this.traduzirCurva(modificador, ruaNome),
      'continue': `Continue na ${ruaNome}`,
      'roundabout': `Na rotatória, siga para ${ruaNome}`,
      'rotary': `Na rotatória, siga para ${ruaNome}`,
      'merge': `Entre na ${ruaNome}`,
      'fork': modificador === 'left' ? `Mantenha-se à esquerda` : `Mantenha-se à direita`,
      'end of road': `No final da rua, vire para ${ruaNome}`
    };
    
    return tipos[tipo] || `Siga para ${ruaNome}`;
  }

  traduzirCurva(modificador, rua) {
    const curvas = {
      'left': `Vire à esquerda na ${rua}`,
      'right': `Vire à direita na ${rua}`,
      'slight left': `Vire levemente à esquerda na ${rua}`,
      'slight right': `Vire levemente à direita na ${rua}`,
      'sharp left': `Vire acentuadamente à esquerda na ${rua}`,
      'sharp right': `Vire acentuadamente à direita na ${rua}`,
      'uturn': `Faça o retorno`
    };
    return curvas[modificador] || `Vire na ${rua}`;
  }

  desenharRota(coordenadas) {
    // Converte [lng, lat] para [lat, lng] (Leaflet usa lat, lng)
    const pontos = coordenadas.map(coord => [coord[1], coord[0]]);
    
    this.rotaLayer = L.polyline(pontos, {
      color: '#3182ce',
      weight: 5,
      opacity: 0.8
    }).addTo(this.mapa);
    
    // Ajusta o zoom para mostrar toda a rota
    this.mapa.fitBounds(this.rotaLayer.getBounds(), { padding: [50, 50] });
  }
}
// ========================================
// APP PRINCIPAL
// ========================================
class App {
  constructor() {
    this.voz = new GuiaVoz();
    this.tema = new TemaAutomatico();
    this.mapa = new Mapa();
    
    this.configurar();
    console.log('🚗 NavegaFácil pronto!');
  }

  configurar() {
    // Formulário de busca
    const form = document.querySelector('.search-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('busca-endereco');
        const endereco = input.value.trim();
        
        if (endereco) {
          this.voz.falar(`Buscando ${endereco}`);
          await this.navegar(endereco);
          input.value = '';
        }
      });
    }
    
    // Botões "Ir" dos favoritos
    document.querySelectorAll('.btn-go').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const item = e.target.closest('.favorite-item');
        const nome = item?.querySelector('.favorite-name')?.textContent;
        
        if (nome) {
          this.voz.falar(`Indo para ${nome}`);
          await this.navegar(nome);
        }
      });
    });
    
    // Botões "Remover" dos favoritos
    document.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const item = e.target.closest('.favorite-item');
        if (item && confirm('Remover este favorito?')) {
          item.remove();
          this.voz.falar('Favorito removido');
        }
      });
    });
  }

  async navegar(destino) {
    const resultado = await this.mapa.irPara(destino);
    
    if (!resultado) {
      this.voz.falar('Não foi possível encontrar o endereço');
      return;
    }
    
    // Atualiza o painel de informações
    this.atualizarPainel(resultado, destino);
    
    // Fala o resumo
    if (resultado.distancia !== '--') {
      this.voz.falar(`Rota calculada. ${resultado.distancia} quilômetros, aproximadamente ${resultado.tempo} minutos.`);
    }
  }

  atualizarPainel(resultado, destino) {
    // Atualiza informações (usando os IDs do seu HTML)
    const elDestino = document.getElementById('destino');
    const elDistancia = document.getElementById('distancia');
    const elTempo = document.getElementById('tempo');
    const elInstrucoes = document.querySelector('.instructions-list');
    
    if (elDestino) {
      elDestino.textContent = resultado.nome?.split(',')[0] || destino;
    }
    
    if (elDistancia) {
      elDistancia.textContent = resultado.distancia + ' km';
    }
    
    if (elTempo) {
      elTempo.textContent = resultado.tempo + ' min';
    }
    
    // Atualiza instruções
    if (elInstrucoes && resultado.instrucoes?.length > 0) {
      elInstrucoes.innerHTML = '';
      
      resultado.instrucoes.forEach((instrucao, index) => {
        const li = document.createElement('li');
        li.textContent = instrucao;
        li.style.cursor = 'pointer';
        
        // Clique para ouvir a instrução
        li.addEventListener('click', () => {
          this.voz.falar(instrucao);
        });
        
        elInstrucoes.appendChild(li);
      });
    } else if (elInstrucoes) {
      elInstrucoes.innerHTML = '<li>Rota calculada! Siga as indicações no mapa.</li>';
    }
    
    // Adiciona ao histórico
    this.adicionarHistorico(destino);
  }

  adicionarHistorico(destino) {
    const lista = document.querySelector('.history-list');
    if (!lista) return;
    
    const agora = new Date();
    const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `
      <span class="history-icon">📍</span>
      <span class="history-name">${destino}</span>
      <span class="history-date">Hoje, ${hora}</span>
    `;
    
    // Clique para navegar novamente
    li.style.cursor = 'pointer';
    li.addEventListener('click', () => {
      this.navegar(destino);
    });
    
    // Adiciona no topo da lista
    lista.insertBefore(li, lista.firstChild);
    
    // Limita a 5 itens
    while (lista.children.length > 5) {
      lista.removeChild(lista.lastChild);
    }
  }
  // No método iniciar() da classe Mapa, adicione:
iniciar() {
  // ... código existente ...
  
  // Adiciona opção de localização manual para testes
  this.criarBotaoLocalizacaoManual();
}

criarBotaoLocalizacaoManual() {
  // Remove botão anterior se existir
  const btnExistente = document.getElementById('btn-loc-manual');
  if (btnExistente) btnExistente.remove();
  
  // Cria o botão
  const btn = document.createElement('button');
  btn.id = 'btn-loc-manual';
  btn.innerHTML = '📍 Definir localização';
  btn.style.cssText = `
    position: fixed;
    top: 100px;
    right: 20px;
    padding: 12px 20px;
    background: #e53e3e;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    z-index: 99999;
    font-size: 14px;
    font-weight: bold;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  `;
  
  btn.addEventListener('click', () => this.abrirModalLocalizacao());
  
  document.body.appendChild(btn);
  
  // Cria o modal
  this.criarModalLocalizacao();
  
  console.log('✅ Botão de localização manual criado');
}

criarModalLocalizacao() {
  // Remove modal anterior se existir
  const modalExistente = document.getElementById('modal-localizacao');
  if (modalExistente) modalExistente.remove();
  
  // Cria o modal
  const modal = document.createElement('div');
  modal.id = 'modal-localizacao';
  modal.innerHTML = `
    <div style="
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999999;
    ">
      <div style="
        background: white;
        padding: 30px;
        border-radius: 15px;
        max-width: 400px;
        width: 90%;
        box-shadow: 0 10px 40px rgba(0,0,0,0.3);
      ">
        <h3 style="margin: 0 0 10px 0; color: #333;">📍 Definir sua localização</h3>
        <p style="margin: 0 0 20px 0; color: #666; font-size: 14px;">
          Digite seu endereço, bairro ou cidade:
        </p>
        <input 
          type="text" 
          id="input-localizacao-manual"
          placeholder="Ex: Queimados, RJ"
          style="
            width: 100%;
            padding: 15px;
            border: 2px solid #ddd;
            border-radius: 8px;
            font-size: 16px;
            box-sizing: border-box;
            margin-bottom: 20px;
          "
        >
        <div style="display: flex; gap: 10px;">
          <button id="btn-confirmar-loc" style="
            flex: 1;
            padding: 15px;
            background: #3182ce;
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
          ">✓ Confirmar</button>
          <button id="btn-cancelar-loc" style="
            flex: 1;
            padding: 15px;
            background: #e2e8f0;
            color: #333;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
          ">Cancelar</button>
        </div>
      </div>
    </div>
  `;
  
  modal.style.display = 'none';
  document.body.appendChild(modal);
  
  // Eventos do modal
  document.getElementById('btn-confirmar-loc').addEventListener('click', () => {
    const input = document.getElementById('input-localizacao-manual');
    const endereco = input.value.trim();
    
    if (endereco) {
      this.buscarEDefinirLocalizacao(endereco);
      this.fecharModalLocalizacao();
    } else {
      input.style.borderColor = '#e53e3e';
      input.placeholder = 'Digite um endereço!';
    }
  });
  
  document.getElementById('btn-cancelar-loc').addEventListener('click', () => {
    this.fecharModalLocalizacao();
  });
  
  // Enter para confirmar
  document.getElementById('input-localizacao-manual').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      document.getElementById('btn-confirmar-loc').click();
    }
  });
}

abrirModalLocalizacao() {
  const modal = document.getElementById('modal-localizacao');
  if (modal) {
    modal.style.display = 'block';
    const input = document.getElementById('input-localizacao-manual');
    input.value = '';
    input.style.borderColor = '#ddd';
    input.focus();
  }
}

fecharModalLocalizacao() {
  const modal = document.getElementById('modal-localizacao');
  if (modal) {
    modal.style.display = 'none';
  }
}

async buscarEDefinirLocalizacao(endereco) {
  try {
    // Mostra loading
    const btnConfirmar = document.getElementById('btn-confirmar-loc');
    if (btnConfirmar) {
      btnConfirmar.textContent = '⏳ Buscando...';
      btnConfirmar.disabled = true;
    }
    
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(endereco)}&limit=1&countrycodes=br`;
    
    const resp = await fetch(url);
    const dados = await resp.json();
    
    if (dados.length === 0) {
      alert('❌ Endereço não encontrado.\n\nTente ser mais específico, ex:\n"Rua das Flores, Queimados, RJ"');
      if (btnConfirmar) {
        btnConfirmar.textContent = '✓ Confirmar';
        btnConfirmar.disabled = false;
      }
      return;
    }
    
    const lat = parseFloat(dados[0].lat);
    const lng = parseFloat(dados[0].lon);
    const nome = dados[0].display_name.split(',')[0];
    
    this.posicaoAtual = [lat, lng];
    this.mapa.setView(this.posicaoAtual, 15);
    
    // Remove marcador anterior
    if (this.marcadorUsuario) {
      this.mapa.removeLayer(this.marcadorUsuario);
    }
    
    const iconeUsuario = L.divIcon({
      html: `<div style="
        background: #3182ce;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>`,
      className: 'marcador-usuario',
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });
    
    this.marcadorUsuario = L.marker(this.posicaoAtual, { icon: iconeUsuario })
      .addTo(this.mapa)
      .bindPopup(`📍 Você está aqui: ${nome}`)
      .openPopup();
    
    console.log('✅ Localização definida:', nome, this.posicaoAtual);
    
    // Feedback visual
    alert(`✅ Localização definida!\n\n📍 ${nome}\n\nAgora busque um destino para calcular a rota.`);
    
  } catch (erro) {
    console.error('Erro ao buscar localização:', erro);
    alert('❌ Erro ao buscar endereço.\n\nVerifique sua conexão e tente novamente.');
  }
  
  // Restaura botão
  const btnConfirmar = document.getElementById('btn-confirmar-loc');
  if (btnConfirmar) {
    btnConfirmar.textContent = '✓ Confirmar';
    btnConfirmar.disabled = false;
  }
}
}
// Cria modal de teste
const modal = document.createElement('div');
modal.innerHTML = `
  <div style="
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999999;
  ">
    <div style="
      background: white;
      padding: 30px;
      border-radius: 15px;
      text-align: center;
    ">
      <h2>📍 Digite sua localização:</h2>
      <input type="text" id="teste-input" placeholder="Ex: Queimados, RJ" style="
        padding: 15px;
        font-size: 18px;
        width: 300px;
        margin: 20px 0;
        border: 2px solid #3182ce;
        border-radius: 8px;
      ">
      <br>
      <button onclick="
        const endereco = document.getElementById('teste-input').value;
        alert('Você digitou: ' + endereco);
        this.parentElement.parentElement.parentElement.remove();
      " style="
        padding: 15px 30px;
        background: #3182ce;
        color: white;
        border: none;
        border-radius: 8px;
        font-size: 16px;
        cursor: pointer;
      ">Confirmar</button>
    </div>
  </div>
`;
document.body.appendChild(modal);
document.getElementById('teste-input').focus();
// ========================================
// INICIA O APP
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});