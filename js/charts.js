/**
 * charts.js — Wrapper enxuto sobre Chart.js para os gráficos do MonitorCare.
 * Mantém no máximo 20 pontos por gráfico para não pesar a página.
 */

import { formatarHora } from "./utils.js";

const OPCOES_BASE_MINI = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 250 },
  plugins: {
    legend: { display: false },
    tooltip: {
      enabled: true,
      mode: "index",
      intersect: false,
      callbacks: {
        title: (items) => items[0]?.label || ""
      }
    }
  },
  elements: {
    point: { radius: 0, hoverRadius: 4 },
    line: { tension: 0.35, borderWidth: 2 }
  },
  scales: {
    x: { display: false },
    y: { display: false }
  }
};

/**
 * Cria um gráfico de linha "mini" (sem eixos visíveis).
 * @param {HTMLCanvasElement} canvas
 * @param {string} cor — cor da linha em hex
 * @param {string} rotulo — texto do dataset
 */
export function criarMiniGrafico(canvas, cor, rotulo = "Valor") {
  if (!canvas || typeof Chart === "undefined") return null;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height || 80);
  grad.addColorStop(0, hexToRgba(cor, 0.35));
  grad.addColorStop(1, hexToRgba(cor, 0.02));
  return new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: rotulo,
        data: [],
        borderColor: cor,
        backgroundColor: grad,
        fill: true
      }]
    },
    options: OPCOES_BASE_MINI
  });
}

/** Cria um gráfico de linha “grande” com eixos visíveis (modal de detalhes). */
export function criarGraficoDetalhe(canvas, cor, rotulo) {
  if (!canvas || typeof Chart === "undefined") return null;
  const ctx = canvas.getContext("2d");
  return new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label: rotulo,
        data: [],
        borderColor: cor,
        backgroundColor: hexToRgba(cor, 0.15),
        fill: true,
        tension: 0.35,
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 200 },
      plugins: { legend: { display: false } },
      elements: { point: { radius: 0 } },
      scales: {
        x: { display: true, ticks: { maxTicksLimit: 4, font: { size: 10 } } },
        y: { display: true, ticks: { font: { size: 10 } } }
      }
    }
  });
}

/** Atualiza um gráfico mini com o histórico mais recente (máx. 20). */
export function atualizarGrafico(chart, historico) {
  if (!chart || !historico) return;
  const ult = historico.slice(-20);
  chart.data.labels = ult.map(p => formatarHora(p.timestamp));
  chart.data.datasets[0].data = ult.map(p => p.valor);
  chart.update("none");
}

function hexToRgba(hex, alpha) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
