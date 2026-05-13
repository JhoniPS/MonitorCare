/**
 * sala-virtual.js — Modal full-screen simulando a sala de teleconsulta.
 *
 * Em produção isso seria um cliente Jitsi/Twilio Video. Aqui é apenas
 * uma UI mockada para ilustrar o fluxo no trabalho acadêmico:
 *   - 2 “tiles” de vídeo (paciente + profissional) com avatar UI Avatars
 *   - Cronômetro contando o tempo de chamada
 *   - Controles fake: mic, câmera, encerrar
 *   - Indicador de "falando" alternando aleatoriamente
 *
 * Uso:
 *   abrirSalaVirtual({
 *     teleId, salaUrl,
 *     paciente: { nome, foto },
 *     profissional: { nome, foto },
 *     aoEncerrar(duracaoSegundos)
 *   })
 */

export function abrirSalaVirtual({ teleId, salaUrl, paciente, profissional, aoEncerrar }) {
  const overlay = document.createElement("div");
  overlay.className = "sala-virtual aberto";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.innerHTML = `
    <div class="topo">
      <div class="titulo">📹 Teleconsulta em andamento <small style="color:rgba(255,255,255,0.5);font-weight:400">${salaUrl || "sala virtual"}</small></div>
      <div class="timer" data-timer>00:00</div>
    </div>
    <div class="palco">
      <div class="video-tile" data-tile="paciente">
        <img src="${paciente.foto || avatarFallback(paciente.nome)}" alt="${paciente.nome}" />
        <span class="legenda"><span class="ind-mic"></span>${paciente.nome}</span>
        <span class="indicador-falando"></span>
      </div>
      <div class="video-tile" data-tile="prof">
        <img src="${profissional.foto || avatarFallback(profissional.nome)}" alt="${profissional.nome}" />
        <span class="legenda"><span class="ind-mic"></span>${profissional.nome} (você)</span>
        <span class="indicador-falando"></span>
      </div>
    </div>
    <div class="controles">
      <button type="button" data-acao="mic" title="Mutar / desmutar microfone">🎤</button>
      <button type="button" data-acao="cam" title="Câmera">📷</button>
      <button type="button" data-acao="encerrar" class="encerrar" title="Encerrar chamada">📞</button>
    </div>
  `;
  document.body.appendChild(overlay);

  // Cronômetro
  const inicio = Date.now();
  const elTimer = overlay.querySelector("[data-timer]");
  const intId = setInterval(() => {
    const seg = Math.floor((Date.now() - inicio) / 1000);
    const m = String(Math.floor(seg / 60)).padStart(2, "0");
    const s = String(seg % 60).padStart(2, "0");
    elTimer.textContent = `${m}:${s}`;
  }, 1000);

  // Indicador "falando" alternando aleatoriamente
  const tiles = overlay.querySelectorAll(".video-tile");
  const intFala = setInterval(() => {
    tiles.forEach(t => t.classList.remove("falando"));
    if (Math.random() < 0.8) {
      tiles[Math.floor(Math.random() * tiles.length)].classList.add("falando");
    }
  }, 1800);

  // Controles
  let micOn = true, camOn = true;
  const btnMic = overlay.querySelector('[data-acao="mic"]');
  const btnCam = overlay.querySelector('[data-acao="cam"]');
  const tileProf = overlay.querySelector('[data-tile="prof"]');

  btnMic.addEventListener("click", () => {
    micOn = !micOn;
    btnMic.classList.toggle("off", !micOn);
    btnMic.textContent = micOn ? "🎤" : "🔇";
    tileProf.classList.toggle("mute", !micOn);
  });
  btnCam.addEventListener("click", () => {
    camOn = !camOn;
    btnCam.classList.toggle("off", !camOn);
    btnCam.textContent = camOn ? "📷" : "🚫";
    tileProf.querySelector("img").style.opacity = camOn ? "1" : "0.15";
  });

  overlay.querySelector('[data-acao="encerrar"]').addEventListener("click", () => {
    const duracao = Math.floor((Date.now() - inicio) / 1000);
    clearInterval(intId);
    clearInterval(intFala);
    overlay.remove();
    if (typeof aoEncerrar === "function") aoEncerrar(duracao);
  });
}

function avatarFallback(nome) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(nome || "?")}&background=0EA5E9&color=fff&size=256`;
}
