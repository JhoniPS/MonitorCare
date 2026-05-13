/**
 * alerts.js — Motor de alertas clínicos do MonitorCare.
 *
 * Implementa as regras da tabela 5.2 do documento de arquitetura
 * (severidade BAIXA / MEDIA / ALTA / CRITICA) e dispara notificações
 * multi-canal simuladas (PUSH, SMS, WhatsApp, EMAIL).
 *
 * Quando um alerta é gerado:
 *   1) Salvamos no “banco” (alertas + notificacoes)
 *   2) Mostramos um toast no canto superior direito
 *   3) Tocamos som (mp3, fallback Web Audio API)
 *   4) Registramos no log de auditoria LGPD
 */

import { gerarId, formatarHora } from "./utils.js";
import {
  salvarAlerta, salvarNotificacao, listarUsuarios, obterUsuario, registrarAuditoria
} from "./mockdb.js";

// ----------------------------------------------------------------------------
//  Regras clínicas (tabela 5.2 do documento)
// ----------------------------------------------------------------------------
//  Cada regra recebe (valor, paciente) e devolve { severidade, mensagem, acao }
//  ou null se o valor está dentro do esperado.
// ----------------------------------------------------------------------------

const REGRAS = {
  // Frequência cardíaca: < 50 ou > 120 bpm → ALTA
  fc: (v, paciente) => {
    if (v < 50)  return { severidade: "ALTA",     mensagem: `Bradicardia: FC ${v} bpm (< 50)`,         acao: "Alerta imediato à equipe" };
    if (v > 120) return { severidade: "ALTA",     mensagem: `Taquicardia: FC ${v} bpm (> 120)`,        acao: "Alerta imediato à equipe" };
    // Faixas personalizadas do plano de cuidado → severidade média
    const fx = paciente.faixas.fc;
    if (v < fx.min || v > fx.max)
      return { severidade: "MEDIA", mensagem: `FC fora do plano de cuidado (${v} bpm, esperado ${fx.min}-${fx.max})`, acao: "Reavaliar paciente" };
    return null;
  },
  // SpO₂: < 90% → CRÍTICA (alerta + ligação automática)
  spo2: (v, paciente) => {
    if (v < 90)  return { severidade: "CRITICA",  mensagem: `Hipoxemia grave: SpO₂ ${v}% (< 90%)`,    acao: "Alerta + ligação automática + protocolo emergência" };
    if (v < 92)  return { severidade: "ALTA",     mensagem: `Saturação baixa: SpO₂ ${v}% (< 92%)`,    acao: "Acionar enfermeiro imediatamente" };
    const fx = paciente.faixas.spo2;
    if (v < fx.min) return { severidade: "MEDIA", mensagem: `SpO₂ abaixo do plano (${v}%, esperado ≥ ${fx.min}%)`, acao: "Orientar oxigenoterapia conforme prescrição" };
    return null;
  },
  // Pressão arterial: > 180/110 → CRÍTICA (protocolo emergência)
  pressao: (sis, dia, paciente) => {
    if (sis > 180 || dia > 110)
      return { severidade: "CRITICA", mensagem: `Crise hipertensiva: ${sis}/${dia} mmHg`,             acao: "Protocolo de emergência hipertensiva" };
    if (sis < 90 || dia < 60)
      return { severidade: "ALTA",    mensagem: `Hipotensão: ${sis}/${dia} mmHg`,                     acao: "Avaliar perfusão e hidratação" };
    if (sis >= 160 || dia >= 100)
      return { severidade: "ALTA",    mensagem: `Hipertensão grave: ${sis}/${dia} mmHg`,              acao: "Acionar enfermeiro" };
    const fxs = paciente.faixas.sistolica;
    const fxd = paciente.faixas.diastolica;
    if (sis < fxs.min || sis > fxs.max || dia < fxd.min || dia > fxd.max)
      return { severidade: "MEDIA",   mensagem: `PA fora do plano (${sis}/${dia} mmHg)`,              acao: "Reavaliar dose anti-hipertensiva" };
    return null;
  },
  // Glicemia: < 70 ou > 250 mg/dL → ALTA
  glicemia: (v, paciente) => {
    if (v < 54)   return { severidade: "CRITICA",  mensagem: `Hipoglicemia grave: ${v} mg/dL (< 54)`, acao: "Administrar glicose imediatamente" };
    if (v > 300)  return { severidade: "CRITICA",  mensagem: `Hiperglicemia severa: ${v} mg/dL (> 300)`, acao: "Verificar cetoacidose / acionar médico" };
    if (v < 70)   return { severidade: "ALTA",     mensagem: `Hipoglicemia: ${v} mg/dL (< 70)`,        acao: "Orientar ingestão de carboidrato simples" };
    if (v > 250)  return { severidade: "ALTA",     mensagem: `Hiperglicemia: ${v} mg/dL (> 250)`,      acao: "Reavaliar dose de insulina" };
    const fx = paciente.faixas.glicemia;
    if (v < fx.min || v > fx.max)
      return { severidade: "MEDIA", mensagem: `Glicemia fora do plano (${v} mg/dL, esperado ${fx.min}-${fx.max})`, acao: "Acompanhar próxima medida" };
    return null;
  }
};

// Mapas auxiliares -----------------------------------------------------------
const ROTULO_TIPO = {
  fc: "Frequência cardíaca",
  spo2: "Saturação O₂",
  pressao: "Pressão arterial",
  glicemia: "Glicemia"
};
const UNIDADE_TIPO = { fc: "bpm", spo2: "%", pressao: "mmHg", glicemia: "mg/dL" };

// Severidade → cor do toast (mapeia para classes existentes: atencao/critico)
const CLASSE_TOAST = { BAIXA: "atencao", MEDIA: "atencao", ALTA: "critico", CRITICA: "critico" };

// ----------------------------------------------------------------------------
//  Som de alerta
// ----------------------------------------------------------------------------
let mudo = false;
let audioCtx = null;
let audioElemento = null;

function beep() {
  if (mudo) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = 800;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    setTimeout(() => osc.stop(), 200);
  } catch (_) { /* navegador bloqueou áudio */ }
}

function tocarSomAlerta() {
  if (mudo) return;
  if (!audioElemento) {
    audioElemento = new Audio("assets/sounds/alerta.mp3");
    audioElemento.volume = 0.5;
    audioElemento.addEventListener("error", () => { audioElemento = "erro"; });
  }
  if (audioElemento === "erro") return beep();
  try {
    audioElemento.currentTime = 0;
    const p = audioElemento.play();
    if (p && typeof p.catch === "function") p.catch(() => beep());
  } catch (_) { beep(); }
}

export function alternarMudo()        { mudo = !mudo; return mudo; }
export function estaMudo()            { return mudo; }
export function definirMudo(v)        { mudo = !!v; }

// ----------------------------------------------------------------------------
//  Toast
// ----------------------------------------------------------------------------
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

export function mostrarToast({ titulo, descricao, severidade = "MEDIA", canais = [] }) {
  const cont = obterContainerToasts();
  const el = document.createElement("div");
  el.className = "toast " + (CLASSE_TOAST[severidade] || "atencao");
  el.setAttribute("role", "alert");
  el.innerHTML = `
    <span class="titulo">${titulo} <small style="font-weight:500;color:var(--color-text-muted)">· ${severidade}</small></span>
    <span class="descricao">${descricao}</span>
    ${canais.length ? `<span class="descricao">📤 Enviado por: ${canais.map(c => `<strong>${c}</strong>`).join(", ")}</span>` : ""}
    <span class="descricao">${formatarHora()}</span>
  `;
  cont.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.3s";
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 320);
  }, 5500);
}

// ----------------------------------------------------------------------------
//  Disparo: dispara notificações multi-canal para a equipe responsável
// ----------------------------------------------------------------------------
function canaisPorSeveridade(sev) {
  switch (sev) {
    case "BAIXA":   return ["PUSH"];
    case "MEDIA":   return ["PUSH", "EMAIL"];
    case "ALTA":    return ["PUSH", "EMAIL", "SMS"];
    case "CRITICA": return ["PUSH", "EMAIL", "SMS", "WHATSAPP"];
    default:        return ["PUSH"];
  }
}

function dispararNotificacoes(alerta, paciente) {
  const canais = canaisPorSeveridade(alerta.severidade);

  // Destinatários:
  //  - enfermeiro responsável (sempre, todos os canais)
  //  - médico responsável (apenas em CRITICA, todos os canais)
  //  - o próprio paciente (sempre, mas apenas em PUSH para não inundar,
  //    com conteúdo orientado em vez de técnico).
  const destinatariosEquipe = [paciente.enfermeiro_responsavel_id];
  if (alerta.severidade === "CRITICA") destinatariosEquipe.push(paciente.medico_responsavel_id);

  destinatariosEquipe.filter(Boolean).forEach(destinatario_id => {
    canais.forEach(canal => {
      salvarNotificacao({
        id: gerarId(),
        alerta_id: alerta.id,
        destinatario_id,
        canal,
        conteudo: `${alerta.mensagem} — paciente ${paciente.nome || paciente.id}`,
        status: "ENVIADO",
        enviado_em: Date.now(),
        criado_em: Date.now()
      });
    });
  });

  // Notificação para o próprio paciente — só PUSH no app dele.
  if (paciente.usuario_id) {
    const orientacao = orientacaoParaPaciente(alerta);
    salvarNotificacao({
      id: gerarId(),
      alerta_id: alerta.id,
      destinatario_id: paciente.usuario_id,
      canal: "PUSH",
      conteudo: orientacao,
      status: "ENVIADO",
      enviado_em: Date.now(),
      criado_em: Date.now()
    });
  }
  return canais;
}

/** Mensagem amigável para o paciente, em linguagem leiga. */
function orientacaoParaPaciente(alerta) {
  const sev = alerta.severidade;
  const sinalNome = ROTULO_TIPO[alerta.tipo] || alerta.tipo;
  if (sev === "CRITICA") {
    return `Atenção: sua ${sinalNome.toLowerCase()} está em nível crítico. A equipe foi avisada e entrará em contato. Procure ficar calmo(a) e em repouso.`;
  }
  if (sev === "ALTA") {
    return `Atenção: sua ${sinalNome.toLowerCase()} saiu da faixa esperada. A equipe de enfermagem foi notificada e pode entrar em contato em breve.`;
  }
  return `Sua ${sinalNome.toLowerCase()} está um pouco fora do seu plano de cuidado. Continue acompanhando.`;
}

// ----------------------------------------------------------------------------
//  Avaliação por tick
// ----------------------------------------------------------------------------

/**
 * Avalia todos os sinais do simulador. Para cada regra que disparar e for
 * mais grave do que o estado anterior (ou novo alerta após “normal”),
 * cria o alerta, dispara notificações e mostra toast.
 *
 * @param {VitalSimulator} simulador — instância com .paciente e .valores
 */
export function verificarSinais(simulador) {
  const paciente = simulador.paciente;

  // Avalia cada sinal independentemente
  const avaliacoes = {
    fc:       REGRAS.fc(simulador.valores.fc, paciente),
    spo2:     REGRAS.spo2(simulador.valores.spo2, paciente),
    pressao:  REGRAS.pressao(simulador.valores.sistolica, simulador.valores.diastolica, paciente),
    glicemia: REGRAS.glicemia(simulador.valores.glicemia, paciente)
  };

  Object.entries(avaliacoes).forEach(([tipo, av]) => {
    const sevAnterior = simulador.statusAnterior[tipo] || "OK";
    const sevAtual = av ? av.severidade : "OK";

    if (sevAtual === sevAnterior) return;       // nada mudou
    simulador.statusAnterior[tipo] = sevAtual;
    if (!av) return;                            // voltou ao normal — sem toast

    const valor = tipo === "pressao"
      ? `${simulador.valores.sistolica}/${simulador.valores.diastolica}`
      : simulador.valores[tipo];

    const alerta = {
      id: gerarId(),
      paciente_id: paciente.id,
      paciente_nome: nomePacienteResumido(paciente),
      tipo,
      valor: typeof valor === "number" ? valor : null,
      valor_texto: String(valor) + " " + (UNIDADE_TIPO[tipo] || ""),
      faixa_esperada: textoFaixa(tipo, paciente),
      severidade: av.severidade,
      mensagem: av.mensagem,
      acao_recomendada: av.acao,
      status: "ABERTO",
      atendido_por: null,
      atendido_em: null,
      observacoes: null,
      criado_em: Date.now()
    };

    salvarAlerta(alerta);
    const canais = dispararNotificacoes(alerta, paciente);

    mostrarToast({
      titulo: `${alerta.paciente_nome} — ${ROTULO_TIPO[tipo] || tipo}`,
      descricao: `${av.mensagem}. ${av.acao}.`,
      severidade: av.severidade,
      canais
    });

    if (av.severidade === "ALTA" || av.severidade === "CRITICA") tocarSomAlerta();
  });
}

function nomePacienteResumido(paciente) {
  // Caso possua `obterPacienteResumo`, usa; senão, cai no nome bruto
  try {
    return paciente.nome || paciente.id;
  } catch { return paciente.id; }
}

function textoFaixa(tipo, paciente) {
  if (tipo === "pressao") {
    const s = paciente.faixas.sistolica, d = paciente.faixas.diastolica;
    return `${s.min}-${s.max} / ${d.min}-${d.max} mmHg`;
  }
  const fx = paciente.faixas[tipo];
  if (!fx) return "";
  return `${fx.min}-${fx.max} ${UNIDADE_TIPO[tipo] || ""}`;
}

// Export auxiliar para outras páginas mostrarem severidade ↔ classe CSS
export const CLASSE_SEVERIDADE = {
  BAIXA: "atencao", MEDIA: "atencao", ALTA: "critico", CRITICA: "critico"
};
export const ROTULO_SEVERIDADE = {
  BAIXA: "Baixa", MEDIA: "Média", ALTA: "Alta", CRITICA: "Crítica"
};
