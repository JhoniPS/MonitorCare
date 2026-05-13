/**
 * auth.js — Autenticação simulada (estática).
 *
 * Como o sistema roda 100 % no navegador (sem backend), a "sessão" é
 * apenas um objeto persistido em localStorage com o usuário logado e
 * um pseudo-JWT (didático, sem assinatura criptográfica real).
 *
 * Em produção, isto seria substituído por:
 *   - auth-service (Keycloak / OAuth 2.0)
 *   - tokens JWT assinados (RS256) com expiração curta
 *   - refresh tokens em HttpOnly cookies
 *   - validação no API Gateway
 *
 * Aqui mantemos o mesmo "formato" para mostrar como ficaria.
 */

import { autenticar, obterUsuario, registrarAuditoria, SENHA_DEMO } from "./mockdb.js";

const CHAVE_SESSAO = "monitorcare_sessao";

// Páginas que cada perfil pode acessar (RBAC simulado).
const PERMISSOES = {
  PACIENTE:   ["paciente.html"],
  ENFERMEIRO: ["enfermeiro.html", "paciente.html", "fluxograma.html", "arquitetura.html", "banco.html", "sobre.html"],
  MEDICO:     ["medico.html", "paciente.html", "enfermeiro.html", "fluxograma.html", "arquitetura.html", "banco.html", "sobre.html"],
  ADMIN:      ["admin.html", "paciente.html", "enfermeiro.html", "medico.html", "arquitetura.html", "banco.html", "fluxograma.html", "sobre.html"]
};

// Onde redirecionar logo após login.
const ROTA_PADRAO = {
  PACIENTE: "paciente.html",
  ENFERMEIRO: "enfermeiro.html",
  MEDICO: "medico.html",
  ADMIN: "admin.html"
};

// ------------------------------------------------------------ JWT-fake
function base64url(obj) {
  const json = JSON.stringify(obj);
  return btoa(unescape(encodeURIComponent(json)))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/** Gera um pseudo-JWT (didático — não assinado de verdade). */
function gerarTokenFake(usuario) {
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    sub: usuario.id,
    name: usuario.nome,
    role: usuario.perfil,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 8 * 3600  // 8h
  };
  return `${base64url(header)}.${base64url(payload)}.demo-signature`;
}

// ------------------------------------------------------------ Sessão
/** Retorna a sessão atual (ou null se não logado). */
export function getSessao() {
  try {
    const s = localStorage.getItem(CHAVE_SESSAO);
    if (!s) return null;
    const sessao = JSON.parse(s);
    // Verificação simples de expiração.
    if (sessao.exp && sessao.exp * 1000 < Date.now()) {
      logout(false);
      return null;
    }
    return sessao;
  } catch {
    return null;
  }
}

export function estaLogado() { return !!getSessao(); }

/** Devolve o objeto do usuário logado (consulta o mockdb). */
export function getUsuarioAtual() {
  const s = getSessao();
  return s ? obterUsuario(s.usuario_id) : null;
}

/**
 * Faz login.
 * @returns { sucesso: true, perfil, redirecionarPara } | { sucesso: false, erro }
 */
export function login(email, senha) {
  const usuario = autenticar(email, senha);
  if (!usuario) {
    return { sucesso: false, erro: "E-mail ou senha incorretos." };
  }
  const token = gerarTokenFake(usuario);
  const payload = JSON.parse(decodeURIComponent(escape(
    atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
  )));
  const sessao = {
    token,
    usuario_id: usuario.id,
    nome: usuario.nome,
    perfil: usuario.perfil,
    iat: payload.iat,
    exp: payload.exp,
    login_em: Date.now()
  };
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
  registrarAuditoria({
    usuario_id: usuario.id,
    acao: "LOGIN",
    tabela_afetada: "usuario",
    registro_id: usuario.id,
    dados_depois: { perfil: usuario.perfil }
  });
  return { sucesso: true, perfil: usuario.perfil, redirecionarPara: ROTA_PADRAO[usuario.perfil] };
}

/** Encerra a sessão. */
export function logout(redirecionar = true) {
  const s = getSessao();
  if (s) {
    registrarAuditoria({
      usuario_id: s.usuario_id,
      acao: "LOGOUT",
      tabela_afetada: "usuario",
      registro_id: s.usuario_id
    });
  }
  localStorage.removeItem(CHAVE_SESSAO);
  if (redirecionar) window.location.href = "login.html";
}

/**
 * Protege uma página: se o usuário não estiver logado, redireciona para login.
 * Se estiver logado mas com perfil sem permissão, redireciona para o dashboard
 * do próprio perfil e exibe alerta.
 *
 * @param {string|string[]} perfisPermitidos perfis com acesso à página atual
 */
export function exigirPerfil(perfisPermitidos) {
  const permitidos = Array.isArray(perfisPermitidos) ? perfisPermitidos : [perfisPermitidos];
  const sessao = getSessao();

  if (!sessao) {
    const destino = window.location.pathname.split("/").pop() || "index.html";
    window.location.href = `login.html?proximo=${encodeURIComponent(destino)}`;
    return null;
  }

  if (!permitidos.includes(sessao.perfil)) {
    alert(`Acesso negado. Esta página é restrita a: ${permitidos.join(", ")}.\nVocê está logado como ${sessao.perfil}.`);
    const rota = ROTA_PADRAO[sessao.perfil] || "index.html";
    window.location.href = rota;
    return null;
  }
  return sessao;
}

/** Rota inicial do perfil atualmente logado (ou null). */
export function rotaInicialPerfilAtual() {
  const s = getSessao();
  return s ? ROTA_PADRAO[s.perfil] : null;
}

export { ROTA_PADRAO, PERMISSOES, SENHA_DEMO };
