/**
 * storage.js — Compatibilidade.
 *
 * O acesso a dados agora vive em js/mockdb.js (o “banco” simulado).
 * Este módulo re-exporta apenas a API antiga (alertas, intervenções e config)
 * para que módulos legados continuem funcionando.
 */

import {
  salvarAlerta as _salvarAlerta,
  listarAlertas as _listarAlertas,
  salvarIntervencao as _salvarIntervencao,
  listarIntervencoes as _listarIntervencoes,
  limparTudo as _limparTudo
} from "./mockdb.js";

export const salvarAlerta = _salvarAlerta;
export const listarAlertas = _listarAlertas;
export const salvarIntervencao = _salvarIntervencao;
export const listarIntervencoes = _listarIntervencoes;
export const limparTudo = _limparTudo;

// Configuração simples (chave/valor) — mantida idêntica à versão anterior.
const CH_CONFIG = "monitorcare_config";
function lerObjeto() { try { return JSON.parse(localStorage.getItem(CH_CONFIG) || "{}"); } catch { return {}; } }
function escreverObjeto(o) { try { localStorage.setItem(CH_CONFIG, JSON.stringify(o)); } catch (_) {} }

export function salvarConfig(chave, valor) {
  const o = lerObjeto();
  o[chave] = valor;
  escreverObjeto(o);
}
export function lerConfig(chave, padrao = null) {
  const o = lerObjeto();
  return chave in o ? o[chave] : padrao;
}

// Compat: marcar alerta como visualizado (não usado mais — mantido por segurança)
export function marcarAlertaVisualizado() { /* obsoleto */ }
