/**
 * app.js — Bootstrap geral do MonitorCare.
 *
 * Aplicado em todas as páginas:
 *   - Inicializa ícones (Lucide)
 *   - Marca link ativo no header
 *   - Botão de mudo (🔇)
 *   - Atalho de teclado Ctrl+Shift+S → painel oculto de simulação avançada
 *
 * As páginas que precisam de dashboards instalam seus próprios módulos
 * inline (paciente.html / enfermeiro.html).
 */

import { marcarLinkAtivo, tempoDecorrido } from "./utils.js";
import { alternarMudo, estaMudo, definirMudo } from "./alerts.js";
import { lerConfig, salvarConfig, limparTudo } from "./storage.js";
import { getSessao, logout } from "./auth.js";
import { listarNotificacoes, marcarNotificacaoLida, marcarTodasNotificacoesLidas, decairBaterias } from "./mockdb.js";

// Painel global que páginas podem usar para registrar callbacks no easter-egg.
const painelSim = {
  callbacks: {
    forcar: null,   // (tipo, valor) -> void
    acelerar: null, // (intervaloMs) -> void
    limpar: null,   // () -> void
    reset:  null    // () -> void
  }
};
window.MonitorCarePainel = painelSim;

document.addEventListener("DOMContentLoaded", () => {
  // Ícones Lucide (se a página incluiu o script)
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }

  marcarLinkAtivo();
  configurarBotaoMudo();
  configurarAtalhoPainel();
  renderizarUsuario();
  montarSinoNotificacoes();
  iniciarTickGlobal();
});

/**
 * Tick global: a cada 15 s decai a bateria de alguns dispositivos. Mantém a
 * simulação “viva” mesmo sem o admin tocar em nada.
 */
let _tickGlobalIniciado = false;
function iniciarTickGlobal() {
  if (_tickGlobalIniciado) return;
  _tickGlobalIniciado = true;
  setInterval(() => {
    try { decairBaterias(); } catch (_) { /* ignora */ }
  }, 15000);
}

/**
 * Mostra um “chip” do usuário logado no header (ou um botão Entrar).
 * Procura por <span data-slot-usuario> em cada página — se não existir,
 * cria um e adiciona dentro do .cabecalho-inner.
 */
function renderizarUsuario() {
  const slot = document.querySelector("[data-slot-usuario]");
  const container = slot || document.querySelector(".cabecalho-inner");
  if (!container) return;

  const sessao = getSessao();
  const wrapper = slot || (() => {
    const w = document.createElement("span");
    w.dataset.slotUsuario = "";
    container.appendChild(w);
    return w;
  })();
  wrapper.innerHTML = "";

  if (!sessao) {
    const arquivo = window.location.pathname.split("/").pop() || "index.html";
    if (arquivo === "login.html") return; // não mostra "Entrar" na própria página de login
    const btn = document.createElement("a");
    btn.href = `login.html?proximo=${encodeURIComponent(arquivo)}`;
    btn.className = "btn btn-primario";
    btn.style.padding = "0.4rem 0.9rem";
    btn.style.fontSize = "0.85rem";
    btn.textContent = "Entrar";
    wrapper.appendChild(btn);
    return;
  }

  const chip = document.createElement("span");
  chip.className = "usuario-chip";
  const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(sessao.nome)}&background=0EA5E9&color=fff&size=64`;
  chip.innerHTML = `
    <img src="${avatar}" alt="" />
    <a href="conta.html" style="color:inherit;text-decoration:none" title="Minha conta">
      <strong style="font-size:0.85rem">${sessao.nome}</strong>
      <span class="perfil-tag">${sessao.perfil}</span>
    </a>
    <button type="button" class="sair" aria-label="Sair">Sair</button>
  `;
  chip.querySelector("button.sair").addEventListener("click", () => logout());
  wrapper.appendChild(chip);
}

function configurarBotaoMudo() {
  const btn = document.querySelector("[data-botao-mudo]");
  if (!btn) return;
  definirMudo(!!lerConfig("mudo", false));
  atualizarVisualMudo(btn);
  btn.addEventListener("click", () => {
    const m = alternarMudo();
    salvarConfig("mudo", m);
    atualizarVisualMudo(btn);
  });
}

function atualizarVisualMudo(btn) {
  const m = estaMudo();
  btn.setAttribute("aria-pressed", String(m));
  btn.innerHTML = m
    ? '<i data-lucide="volume-x"></i><span>Som</span>'
    : '<i data-lucide="volume-2"></i><span>Som</span>';
  if (window.lucide) window.lucide.createIcons();
}

function configurarAtalhoPainel() {
  // Cria o painel se ele ainda não existe (mesmo HTML para todas as páginas).
  let painel = document.querySelector(".painel-simulacao");
  if (!painel) {
    painel = document.createElement("aside");
    painel.className = "painel-simulacao";
    painel.setAttribute("role", "dialog");
    painel.setAttribute("aria-label", "Painel avançado de simulação");
    painel.innerHTML = `
      <h3>
        🛠 Simulação avançada
        <button type="button" class="btn-fechar" data-fechar-painel aria-label="Fechar painel">×</button>
      </h3>
      <p style="font-size:0.8rem;color:var(--color-text-muted);margin:0 0 0.5rem">
        Modo de testes — não exibido por padrão.
      </p>

      <label for="painel-tipo">Forçar valor de sinal</label>
      <select id="painel-tipo">
        <option value="fc">Frequência cardíaca</option>
        <option value="spo2">Saturação O₂</option>
        <option value="sistolica">Pressão sistólica</option>
        <option value="diastolica">Pressão diastólica</option>
        <option value="glicemia">Glicemia</option>
      </select>
      <input id="painel-valor" type="number" placeholder="Ex: 145" style="margin-top:0.4rem"/>
      <button type="button" class="btn btn-primario" style="width:100%;margin-top:0.4rem" data-painel-forcar>
        Aplicar
      </button>

      <label for="painel-intervalo" style="margin-top:0.75rem">Intervalo (ms)</label>
      <select id="painel-intervalo">
        <option value="500">500ms (rápido)</option>
        <option value="1500">1500ms</option>
        <option value="3000" selected>3000ms (padrão)</option>
      </select>
      <button type="button" class="btn btn-secundario" style="width:100%;margin-top:0.4rem" data-painel-acelerar>
        Reconfigurar simulação
      </button>

      <div style="display:flex;gap:0.4rem;margin-top:0.75rem">
        <button type="button" class="btn btn-secundario" style="flex:1" data-painel-limpar>
          Limpar histórico
        </button>
        <button type="button" class="btn btn-alerta" style="flex:1" data-painel-reset>
          Resetar storage
        </button>
      </div>
    `;
    document.body.appendChild(painel);
  }

  // Atalho Ctrl+Shift+S
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === "S" || e.key === "s")) {
      e.preventDefault();
      painel.classList.toggle("aberto");
    }
  });

  painel.querySelector("[data-fechar-painel]").addEventListener("click", () => {
    painel.classList.remove("aberto");
  });

  painel.querySelector("[data-painel-forcar]").addEventListener("click", () => {
    const tipo = painel.querySelector("#painel-tipo").value;
    const valor = parseFloat(painel.querySelector("#painel-valor").value);
    if (Number.isNaN(valor)) {
      alert("Informe um valor numérico válido.");
      return;
    }
    if (typeof painelSim.callbacks.forcar === "function") {
      painelSim.callbacks.forcar(tipo, valor);
    } else {
      alert("Esta página não possui simulação ativa para forçar valor.");
    }
  });

  painel.querySelector("[data-painel-acelerar]").addEventListener("click", () => {
    const intervalo = parseInt(painel.querySelector("#painel-intervalo").value, 10);
    if (typeof painelSim.callbacks.acelerar === "function") {
      painelSim.callbacks.acelerar(intervalo);
    }
  });

  painel.querySelector("[data-painel-limpar]").addEventListener("click", () => {
    if (typeof painelSim.callbacks.limpar === "function") {
      painelSim.callbacks.limpar();
    }
  });

  painel.querySelector("[data-painel-reset]").addEventListener("click", async () => {
    const { confirmar, alertar } = await import("./ui.js");
    if (await confirmar({
      titulo: "Resetar storage",
      mensagem: "Apagar TODO o histórico do MonitorCare salvo neste navegador?",
      confirmar: "Apagar tudo",
      perigoso: true
    })) {
      limparTudo();
      if (typeof painelSim.callbacks.reset === "function") painelSim.callbacks.reset();
      await alertar({ titulo: "Pronto", mensagem: "Storage limpo." });
    }
  });
}

// ============================================================================
//  Sino de notificações universal
// ============================================================================
const ICONE_CANAL = { PUSH: "🔔", EMAIL: "📧", SMS: "✉️", WHATSAPP: "💬" };

function montarSinoNotificacoes() {
  const sessao = getSessao();
  if (!sessao) return;
  // Insere o sino logo antes do chip do usuário (data-slot-usuario).
  const slot = document.querySelector("[data-slot-usuario]");
  if (!slot) return;

  if (document.getElementById("sino-wrapper")) return;
  const wrap = document.createElement("span");
  wrap.id = "sino-wrapper";
  wrap.className = "sino-wrapper";
  wrap.innerHTML = `
    <button type="button" class="btn-sino" aria-label="Notificações" title="Notificações">
      🔔
      <span class="badge-num" data-badge>0</span>
    </button>
    <div class="painel-sino" role="dialog" aria-label="Notificações recentes">
      <h4>
        <span>🔔 Notificações</span>
        <button type="button" data-marcar-todas>Marcar todas como lidas</button>
      </h4>
      <div class="lista-notifs" data-lista></div>
    </div>
  `;
  slot.parentNode.insertBefore(wrap, slot);

  const botao = wrap.querySelector(".btn-sino");
  const painel = wrap.querySelector(".painel-sino");
  const badge = wrap.querySelector("[data-badge]");
  const lista = wrap.querySelector("[data-lista]");

  function render() {
    const notifs = listarNotificacoes({ destinatario_id: sessao.usuario_id });
    const naoLidas = notifs.filter(n => !n.lido_em).length;
    badge.textContent = naoLidas > 9 ? "9+" : String(naoLidas);
    badge.classList.toggle("visivel", naoLidas > 0);

    if (!notifs.length) {
      lista.innerHTML = '<p class="vazio">Sem notificações para você.</p>';
      return;
    }
    lista.innerHTML = "";
    notifs.slice(0, 12).forEach(n => {
      const div = document.createElement("div");
      div.className = "nota" + (n.lido_em ? "" : " nao-lido");
      div.innerHTML = `
        <span class="icone-canal" aria-hidden="true">${ICONE_CANAL[n.canal] || "🔔"}</span>
        <div class="info">
          <strong>${n.canal}</strong>
          <span>${n.conteudo}</span>
          <small>${tempoDecorrido(n.criado_em)} · ${n.status}</small>
        </div>
      `;
      div.addEventListener("click", () => {
        marcarNotificacaoLida(n.id);
        render();
      });
      lista.appendChild(div);
    });
  }
  render();

  botao.addEventListener("click", (e) => {
    e.stopPropagation();
    painel.classList.toggle("aberto");
    if (painel.classList.contains("aberto")) render();
  });
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) painel.classList.remove("aberto");
  });
  wrap.querySelector("[data-marcar-todas]").addEventListener("click", () => {
    marcarTodasNotificacoesLidas(sessao.usuario_id);
    render();
  });

  // Re-render periódico para refletir novas notificações geradas pelo simulador.
  setInterval(render, 5000);
}
