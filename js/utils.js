/**
 * utils.js — Funções utilitárias usadas em todo o sistema.
 */

/** Gera um identificador único curto (não criptográfico). */
export function gerarId() {
  return "id-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
}

/** Formata um timestamp em HH:MM:SS. */
export function formatarHora(timestamp = Date.now()) {
  const d = new Date(timestamp);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** Formata um timestamp em DD/MM/YYYY HH:MM. */
export function formatarDataHora(timestamp) {
  const d = new Date(timestamp);
  return d.toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

/** Distância em segundos/minutos/horas em relação ao agora. */
export function tempoDecorrido(timestamp) {
  const diff = Math.max(0, Date.now() - timestamp);
  const segundos = Math.floor(diff / 1000);
  if (segundos < 60) return `há ${segundos}s`;
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `há ${minutos}min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas}h`;
  const dias = Math.floor(horas / 24);
  return `há ${dias}d`;
}

/** Marca o link ativo na navegação do header. */
export function marcarLinkAtivo() {
  const arquivo = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-principal a").forEach(a => {
    const href = a.getAttribute("href");
    if (href === arquivo || (arquivo === "" && href === "index.html")) {
      a.classList.add("ativo");
    }
  });
}

/** Constrói um nó DOM a partir de uma string HTML. */
export function criarNo(html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}

/** Constante de mapeamento de status → rótulo amigável em português. */
export const ROTULO_STATUS = {
  normal: "Normal",
  atencao: "Atenção",
  critico: "Crítico"
};
