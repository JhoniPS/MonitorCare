/**
 * ui.js — Utilitários visuais globais.
 *
 * Substitui window.alert / window.confirm por modais estilizados e fornece
 * toasts de sucesso/erro/info consistentes com o tema MonitorCare.
 *
 * API:
 *   confirmar({ titulo, mensagem, confirmar?, cancelar?, perigoso? }) → Promise<boolean>
 *   alertar({ titulo, mensagem })                                       → Promise<void>
 *   toast({ titulo, descricao, tipo: 'sucesso'|'info'|'atencao'|'critico' })
 */

import { formatarHora } from "./utils.js";

// ---------------------------------------------------------------- Overlay
function montarOverlay() {
  let o = document.getElementById("mc-confirm-overlay");
  if (o) return o;
  o = document.createElement("div");
  o.id = "mc-confirm-overlay";
  o.className = "modal-overlay";
  o.setAttribute("role", "dialog");
  o.setAttribute("aria-modal", "true");
  o.innerHTML = `
    <div class="modal confirm-modal">
      <div class="modal-cabecalho">
        <h3 id="mc-confirm-titulo">Confirmar</h3>
        <button type="button" class="btn-fechar" data-fechar aria-label="Fechar">×</button>
      </div>
      <p id="mc-confirm-msg"></p>
      <div class="confirm-acoes">
        <button type="button" class="btn btn-secundario" data-cancelar>Cancelar</button>
        <button type="button" class="btn btn-primario" data-confirmar>Confirmar</button>
      </div>
    </div>
  `;
  document.body.appendChild(o);
  return o;
}

/** Modal de confirmação. Retorna Promise<boolean>. */
export function confirmar({ titulo = "Confirmar", mensagem = "", confirmar: txtConfirmar = "Confirmar", cancelar = "Cancelar", perigoso = false } = {}) {
  const overlay = montarOverlay();
  overlay.querySelector("#mc-confirm-titulo").textContent = titulo;
  overlay.querySelector("#mc-confirm-msg").innerHTML = mensagem;
  const btnConfirmar = overlay.querySelector("[data-confirmar]");
  const btnCancelar = overlay.querySelector("[data-cancelar]");
  const btnFechar = overlay.querySelector("[data-fechar]");

  btnConfirmar.textContent = txtConfirmar;
  btnCancelar.textContent = cancelar;
  btnConfirmar.className = "btn " + (perigoso ? "btn-alerta" : "btn-primario");
  btnCancelar.style.display = "";

  return new Promise(resolve => {
    const fechar = (resposta) => {
      overlay.classList.remove("aberto");
      btnConfirmar.replaceWith(btnConfirmar.cloneNode(true));
      btnCancelar.replaceWith(btnCancelar.cloneNode(true));
      btnFechar.replaceWith(btnFechar.cloneNode(true));
      // Reatribuir handlers depois de clonar
      resolve(resposta);
    };
    btnConfirmar.addEventListener("click", () => fechar(true), { once: true });
    btnCancelar.addEventListener("click", () => fechar(false), { once: true });
    btnFechar.addEventListener("click", () => fechar(false), { once: true });
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(false); }, { once: true });
    overlay.classList.add("aberto");
  });
}

/** Alerta informativo (apenas botão OK). */
export function alertar({ titulo = "Atenção", mensagem = "" } = {}) {
  const overlay = montarOverlay();
  overlay.querySelector("#mc-confirm-titulo").textContent = titulo;
  overlay.querySelector("#mc-confirm-msg").innerHTML = mensagem;
  const btnConfirmar = overlay.querySelector("[data-confirmar]");
  const btnCancelar = overlay.querySelector("[data-cancelar]");
  const btnFechar = overlay.querySelector("[data-fechar]");
  btnConfirmar.textContent = "OK";
  btnConfirmar.className = "btn btn-primario";
  btnCancelar.style.display = "none";

  return new Promise(resolve => {
    const fechar = () => {
      overlay.classList.remove("aberto");
      resolve();
    };
    btnConfirmar.addEventListener("click", fechar, { once: true });
    btnFechar.addEventListener("click", fechar, { once: true });
    overlay.addEventListener("click", (e) => { if (e.target === overlay) fechar(); }, { once: true });
    overlay.classList.add("aberto");
  });
}

// ---------------------------------------------------------------- Toast
function obterContainerToasts() {
  let c = document.querySelector(".toast-container");
  if (!c) {
    c = document.createElement("div");
    c.className = "toast-container";
    c.setAttribute("aria-live", "polite");
    c.setAttribute("aria-atomic", "true");
    document.body.appendChild(c);
  }
  return c;
}

/**
 * Toast leve. Aceita tipos: 'sucesso' | 'info' | 'atencao' | 'critico'.
 * Para alertas clínicos use alerts.js → mostrarToast (com canais etc.).
 */
export function toast({ titulo = "", descricao = "", tipo = "info" } = {}) {
  const cont = obterContainerToasts();
  const el = document.createElement("div");
  el.className = `toast ${tipo}`;
  el.setAttribute("role", "status");
  el.innerHTML = `
    <span class="titulo">${titulo}</span>
    ${descricao ? `<span class="descricao">${descricao}</span>` : ""}
    <span class="descricao">${formatarHora()}</span>
  `;
  cont.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.3s";
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 320);
  }, 3500);
}
