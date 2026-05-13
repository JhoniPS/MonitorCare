/**
 * simulator.js — Motor de simulação de sinais vitais.
 *
 * Algoritmo: random walk com tendência ao centro da faixa
 * + 5% de chance de "evento clínico" (sai bruscamente da faixa).
 *
 * Sinais simulados:
 *   fc          — frequência cardíaca (bpm)
 *   spo2        — saturação de oxigênio (%)
 *   sistolica   — pressão arterial sistólica (mmHg)
 *   diastolica  — pressão arterial diastólica (mmHg)
 *   glicemia    — glicemia capilar (mg/dL)
 */

export class VitalSimulator {
  constructor(paciente) {
    this.paciente = paciente;
    this.valores = {
      fc: this._iniciar("fc"),
      spo2: this._iniciar("spo2"),
      sistolica: this._iniciar("sistolica"),
      diastolica: this._iniciar("diastolica"),
      glicemia: this._iniciar("glicemia")
    };
    this.historico = { fc: [], spo2: [], sistolica: [], diastolica: [], glicemia: [] };
    this.pausado = false;
    this.callbacks = [];
    this.intervalId = null;
    this.intervaloMs = 3000;
    this.statusAnterior = {};
  }

  _iniciar(tipo) {
    const faixa = this.paciente.faixas[tipo];
    return Math.round((faixa.min + faixa.max) / 2);
  }

  _proximoValor(tipo) {
    const faixa = this.paciente.faixas[tipo];
    const centro = (faixa.min + faixa.max) / 2;
    const amplitude = (faixa.max - faixa.min) / 2;
    const atual = this.valores[tipo];

    // Random walk: variação pequena + força de retorno ao centro
    const variacao = (Math.random() - 0.5) * amplitude * 0.3;
    const retornoCentro = (centro - atual) * 0.1;
    let novo = atual + variacao + retornoCentro;

    // 5% de chance de evento clínico (sai da faixa)
    if (Math.random() < 0.05) {
      const direcao = Math.random() < 0.5 ? -1 : 1;
      novo += direcao * amplitude * 0.8;
    }

    // Limita a valores fisiologicamente possíveis
    const limites = {
      fc: [30, 200],
      spo2: [70, 100],
      sistolica: [70, 220],
      diastolica: [40, 130],
      glicemia: [40, 400]
    };
    novo = Math.max(limites[tipo][0], Math.min(limites[tipo][1], novo));
    return Math.round(novo);
  }

  /**
   * Executa uma iteração da simulação. Atualiza os valores, anexa no
   * histórico (mantendo no máx. 20 pontos) e invoca os callbacks.
   */
  tick() {
    if (this.pausado) return;
    const ts = Date.now();
    Object.keys(this.valores).forEach(tipo => {
      this.valores[tipo] = this._proximoValor(tipo);
      this.historico[tipo].push({ valor: this.valores[tipo], timestamp: ts });
      if (this.historico[tipo].length > 20) this.historico[tipo].shift();
    });
    this.callbacks.forEach(cb => cb(this.valores, this.historico));
  }

  iniciar(intervaloMs = 3000) {
    this.intervaloMs = intervaloMs;
    if (this.intervalId) clearInterval(this.intervalId);
    // Tick inicial imediato para popular gráficos.
    this.tick();
    this.intervalId = setInterval(() => this.tick(), this.intervaloMs);
  }

  parar()    { if (this.intervalId) clearInterval(this.intervalId); this.intervalId = null; }
  pausar()   { this.pausado = true; }
  retomar()  { this.pausado = false; }
  alternarPausa() { this.pausado = !this.pausado; return this.pausado; }

  /** Permite forçar um valor (usado pelo painel avançado). */
  forcarValor(tipo, valor) {
    if (!(tipo in this.valores)) return;
    this.valores[tipo] = Math.round(valor);
    this.historico[tipo].push({ valor: this.valores[tipo], timestamp: Date.now() });
    if (this.historico[tipo].length > 20) this.historico[tipo].shift();
    this.callbacks.forEach(cb => cb(this.valores, this.historico));
  }

  /** Apaga histórico mantendo valores atuais. */
  limparHistorico() {
    Object.keys(this.historico).forEach(k => { this.historico[k] = []; });
  }

  onUpdate(callback) { this.callbacks.push(callback); }

  /**
   * Devolve o status clínico de um sinal:
   *   'normal'  — dentro da faixa
   *   'atencao' — fora da faixa, dentro de ±15% dos limites
   *   'critico' — fora da faixa em mais de 15%
   */
  getStatus(tipo) {
    const valor = this.valores[tipo];
    const faixa = this.paciente.faixas[tipo];
    if (valor < faixa.min * 0.85 || valor > faixa.max * 1.15) return "critico";
    if (valor < faixa.min || valor > faixa.max) return "atencao";
    return "normal";
  }

  /** Status combinado da pressão arterial (pior dos dois ramos). */
  getStatusPressao() {
    const s = this.getStatus("sistolica");
    const d = this.getStatus("diastolica");
    const ordem = { normal: 0, atencao: 1, critico: 2 };
    return ordem[s] >= ordem[d] ? s : d;
  }

  /** Status geral do paciente (pior dos sinais). */
  getStatusGeral() {
    const ordem = { normal: 0, atencao: 1, critico: 2 };
    const lista = [
      this.getStatus("fc"),
      this.getStatus("spo2"),
      this.getStatusPressao(),
      this.getStatus("glicemia")
    ];
    return lista.sort((a, b) => ordem[b] - ordem[a])[0];
  }
}
