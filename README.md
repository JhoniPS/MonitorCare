# 🩺 MonitorCare — Plataforma de Monitoramento Remoto de Pacientes

> Trabalho acadêmico do **Grupo 4** — Curso de Enfermagem.
> Demonstração **100 % estática** (HTML/CSS/JS puro) de uma plataforma
> **eHealth** baseada em arquitetura **cloud-native** com integração IoT,
> regras clínicas, alertas multi-canal e auditoria LGPD.

📂 Roda no GitHub Pages sem nenhum backend — todos os "microsserviços" do
documento de arquitetura são simulados no navegador, e as 9 tabelas do
banco vivem em memória + `localStorage`.

---

## ✨ O que você encontra no sistema

| Página | Descrição |
|---|---|
| 🧑 **Paciente** | Dashboard do paciente em casa: 4 sinais vitais em tempo real, dispositivos pareados, plano de cuidado e equipe responsável. |
| 👩‍⚕️ **Enfermeiro** | Lista de pacientes monitorados, alertas com status (ABERTO/EM_ATEND/RESOLVIDO), dispositivos, plano de cuidado, teleconsultas. |
| 👨‍⚕️ **Médico** | Relatório consolidado, KPIs (alertas críticos / altos / teleconsultas), agenda. |
| 🛡️ **Admin** | Gestão de usuários e dispositivos IoT, log de **auditoria LGPD**, histórico de notificações multi-canal. |
| 📐 **Arquitetura** | Visualização das **5 camadas** (apresentação → gateway → microsserviços → dados → IoT) e tabela de regras clínicas. |
| 🗄 **Banco** | Diagrama ER das **9 entidades**, schema SQL completo (PostgreSQL + TimescaleDB), queries de exemplo, dados atuais. |
| 🔁 **Fluxo** | Animação do caminho do dado: dispositivo → MQTT → microsserviços → WebSocket → equipe. |
| 📖 **Sobre** | Objetivos, integrantes do grupo, tecnologias da demo vs. arquitetura alvo. |

---

## 🏗 Arquitetura demonstrada

```
┌─────────────────────────────────────────────────────────────┐
│  Apresentação:  App Paciente · Dashboard Web · App Enfermeiro │
├─────────────────────────────────────────────────────────────┤
│  Gateway:       Kong/NGINX  +  Keycloak (OAuth 2.0/JWT)      │
├─────────────────────────────────────────────────────────────┤
│  Microsserviços: auth · user · patient · device · measurement│
│                  · alert · notification · careplan · tele ·  │
│                  report                                       │
├─────────────────────────────────────────────────────────────┤
│  Dados:    PostgreSQL · TimescaleDB · Redis · RabbitMQ ·     │
│            MQTT (Mosquitto) · MinIO/S3                       │
├─────────────────────────────────────────────────────────────┤
│  IoT:      ⌚ Smartwatch · 🩸 Oxímetro · 🩺 Tensiômetro ·    │
│            💉 Glicosímetro                                   │
└─────────────────────────────────────────────────────────────┘
```

Veja [`arquitetura.html`](./arquitetura.html) para a visualização completa.

---

## 🚨 Regras clínicas (tabela 5.2 do documento)

| Parâmetro | Valor | Severidade | Ação |
|---|---|---|---|
| Frequência cardíaca | < 50 ou > 120 bpm | **ALTA** | Alerta imediato à equipe |
| SpO₂ | < 90 % | **CRÍTICA** | Alerta + ligação automática + protocolo de emergência |
| Pressão arterial | > 180/110 mmHg | **CRÍTICA** | Alerta + protocolo de crise hipertensiva |
| Glicemia | < 70 ou > 250 mg/dL | **ALTA** | Alerta + orientação ao paciente |

Cada alerta dispara notificações conforme a severidade:

| Severidade | Canais acionados |
|---|---|
| BAIXA   | PUSH |
| MÉDIA   | PUSH + EMAIL |
| ALTA    | PUSH + EMAIL + SMS |
| CRÍTICA | PUSH + EMAIL + SMS + WhatsApp + médico responsável também recebe |

---

## 🗄 Modelo de dados (9 tabelas)

`usuario` · `paciente` · `dispositivo` · `medicao` (hypertable Timescale) ·
`alerta` · `notificacao` · `plano_cuidado` · `teleconsulta` · `auditoria` (LGPD)

Veja o schema SQL completo em [`banco.html`](./banco.html).

---

## ▶️ Como rodar localmente

O sistema usa **módulos ES6** (`import/export`) — abrir o `index.html`
direto via `file://` é bloqueado pelo navegador por CORS. Sirva por HTTP:

```bash
cd monitorcare
python -m http.server 8000
# abra http://localhost:8000
```

Ou com Node:

```bash
npx serve monitorcare
```

Ou ainda **Live Server** (extensão do VS Code).

---

## 🚀 Deploy no GitHub Pages

1. Crie um repositório no GitHub (ex.: `monitorcare`).
2. Suba o conteúdo da pasta `monitorcare/` para a raiz do repo:
   ```bash
   git init
   git add .
   git commit -m "feat: MonitorCare v2 (arquitetura completa)"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/monitorcare.git
   git push -u origin main
   ```
3. No GitHub: **Settings → Pages → Source: Deploy from a branch · main · /(root) → Save**.
4. Aguarde 1–2 min — a URL pública aparece em **Settings → Pages**.

---

## 🗂 Estrutura de arquivos

```
monitorcare/
├── index.html              Landing (4 perfis + atalhos para docs)
├── paciente.html           Dashboard do paciente (sinais vitais)
├── enfermeiro.html         Painel da enfermagem (alertas + intervenções)
├── medico.html             Painel do médico (KPIs + relatório consolidado)
├── admin.html              Painel admin (usuários + dispositivos + auditoria)
├── arquitetura.html        Camadas, stack, regras de alerta
├── banco.html              Diagrama ER + schema SQL + queries
├── fluxograma.html         Fluxo animado MQTT → WebSocket
├── sobre.html              Sobre o trabalho e a equipe
├── css/
│   ├── style.css           Reset, variáveis, componentes globais
│   ├── dashboard.css       Cards, tabelas, badges, schema ER, KPIs
│   └── responsive.css      Media queries (mobile/tablet/desktop)
├── js/
│   ├── app.js              Bootstrap (nav, mudo, painel easter egg)
│   ├── mockdb.js           "Banco" em memória + localStorage (9 entidades)
│   ├── patients.js         Compat: re-exporta PACIENTES do mockdb
│   ├── storage.js          Compat: API antiga de localStorage
│   ├── simulator.js        Motor de simulação (random walk + eventos)
│   ├── alerts.js           Regras clínicas + toasts + notificações
│   ├── charts.js           Wrapper do Chart.js
│   └── utils.js            Helpers (datas, IDs, etc.)
├── assets/
│   ├── img/
│   └── sounds/             alerta.mp3 (opcional — fallback é beep nativo)
└── README.md
```

---

## 🔐 Login & contas demo

A primeira tela do sistema agora é **`login.html`**. Você pode:

1. Clicar em qualquer um dos 4 cards de **login rápido** (uma conta de cada perfil)
2. Ou digitar o e-mail + senha manualmente

> Senha padrão de demonstração: **`123456`** (mesma para todos os 6 usuários).

### Contas disponíveis

| Perfil | E-mail | Credencial profissional |
|---|---|---|
| 🧑 PACIENTE  | `antonio@exemplo.com`   | Sr. Antônio Silva (72) |
| 🧑 PACIENTE  | `maria@exemplo.com`     | Sra. Maria Oliveira (58) |
| 🧑 PACIENTE  | `carlos@exemplo.com`    | Sr. Carlos Mendes (45) |
| 👩‍⚕️ ENFERMEIRO | `joana@monitorcare.io`  | COREN-SP 123.456 |
| 👨‍⚕️ MÉDICO    | `ricardo@monitorcare.io`| CRM-SP 78.910 |
| 🛡️ ADMIN     | `admin@monitorcare.io`  | — |

### O que cada perfil vê

| Página | PACIENTE | ENFERMEIRO | MÉDICO | ADMIN |
|---|:---:|:---:|:---:|:---:|
| `paciente.html` (próprio prontuário) | ✅ | ✅ | ✅ | ✅ |
| `enfermeiro.html` | ❌ | ✅ | ✅ | ✅ |
| `medico.html` | ❌ | ❌ | ✅ | ✅ |
| `admin.html` | ❌ | ❌ | ❌ | ✅ |
| `arquitetura.html` / `banco.html` / `fluxograma.html` / `sobre.html` | ✅ | ✅ | ✅ | ✅ |

- O **paciente** logado vê apenas o **próprio prontuário** (sem dropdown de seleção)
- Tentar acessar uma página sem permissão redireciona para o dashboard do perfil
- A sessão expira em **8 horas** (configurável em `auth.js`)
- Login e logout são registrados na tabela `auditoria` (LGPD)

> 🛡️ Em produção, esta camada seria **Keycloak + OAuth 2.0 + JWT assinado**. Aqui simulamos o mesmo formato (token de 3 partes em base64) apenas para fins didáticos.

---

## 👥 Atores e dados mockados

### Usuários
| Nome | Perfil | Credencial |
|---|---|---|
| Antônio Silva (72)  | PACIENTE   | — |
| Maria Oliveira (58) | PACIENTE   | — |
| Carlos Mendes (45)  | PACIENTE   | — |
| Enf. Joana Lima     | ENFERMEIRO | COREN-SP 123.456 |
| Dr. Ricardo Souza   | MÉDICO     | CRM-SP 78.910 |
| Admin Sistema       | ADMIN      | — |

### Pacientes
| Paciente            | Perfil          | Condição |
|---|---|---|
| Sr. Antônio Silva   | IDOSO           | Hipertensão + Diabetes Tipo 2 |
| Sra. Maria Oliveira | POS_OPERATORIO  | Cirurgia cardíaca (7º dia) |
| Sr. Carlos Mendes   | CRONICO         | DPOC GOLD III + IC classe II |

Cada paciente tem 2-3 dispositivos pareados (smartwatch, oxímetro, tensiômetro,
glicosímetro) com bateria e status, plano de cuidado ativo e teleconsulta agendada.

---

## 🎮 Atalhos & recursos

| Atalho | O que faz |
|---|---|
| `Ctrl + Shift + S` | Abre painel oculto de **Simulação Avançada** |
| Botão 🔇 | Liga/desliga som dos alertas críticos |
| Filtros do enfermeiro | Todos · Em Alerta · Estáveis |
| Botão "Atender" no alerta | Marca como EM_ATENDIMENTO + registra observação |
| Botão "Resetar storage" no Admin | Apaga todos os alertas/notificações/auditoria |

---

## 🔒 Segurança e LGPD (simulada)

Toda ação sensível (visualizar prontuário, criar alerta, registrar intervenção,
atualizar status) é gravada na tabela `auditoria` com:

- `usuario_id` — quem fez
- `acao` — o que foi feito (`VISUALIZAR_PRONTUARIO`, `CRIAR_ALERTA`, etc.)
- `tabela_afetada` e `registro_id`
- `dados_depois` em JSONB
- `ip_origem` e `user_agent`
- `timestamp`

Veja o log completo na aba **Auditoria** do painel **Admin**.

---

## 🧰 Recursos funcionais por perfil

### 🧑 Paciente
- Painel com **7 abas**: Sinais Vitais · Plano de Cuidado · Medicações · Dispositivos · Teleconsultas · Histórico de Alertas · Intervenções
- Botão **"Auto-aferição manual"** para registrar uma medição feita manualmente
- Vê apenas o **próprio prontuário** (sem dropdown de outros pacientes)
- Entrada direta na sala virtual nas teleconsultas AGENDADAS

### 👩‍⚕️ Enfermeiro(a)
- KPIs: pacientes · alertas críticos/altos 24h · em atendimento
- **Busca textual** + filtros por severidade e status
- Para cada alerta: **Atender** · **Resolver** · **Falso positivo** (com observação)
- Filtros por estado (Todos / Em Alerta / Estáveis) + busca por nome/condição
- Modal de detalhes com dispositivos pareados, plano de cuidado e teleconsultas
- Registrar intervenção clínica (assinada pelo usuário logado)

### 👨‍⚕️ Médico
- KPIs + relatório consolidado dos pacientes (perfil clínico, comorbidades, medicações, alertas 24h)
- 3 abas: Relatório · Alertas · Agenda
- **Prescrever** → modal cria prescrição e vincula à próxima teleconsulta (cria uma nova se necessário)
- **Agendar teleconsulta** → modal completo com data/hora, duração e anotações
- **Iniciar / Finalizar / Cancelar** teleconsultas com registro de anotações

### 🛡️ Admin
- 4 abas: Usuários · Dispositivos · Auditoria LGPD · Notificações — todas com **busca + filtros**
- **Ativar/Desativar usuário** (não pode desativar a si mesmo)
- **Editar dispositivo** (bateria, status) — abre modal
- Filtros na auditoria por ação e busca textual
- Botão **"Resetar storage"** com confirmação estilizada

### 🔔 Universal
- **Sino de notificações** no header (badge com contador, dropdown com últimas 12, marcar como lido)
- **Chip do usuário** com link para `conta.html` ("Minha conta")
- Página **`conta.html`**: dados cadastrais, sessão atual (JWT preview), atividades LGPD do próprio usuário
- Modais e toasts estilizados (substituem `alert/confirm/prompt` nativos)

## 🛣 Roadmap

- [ ] Modo escuro (`prefers-color-scheme`)
- [ ] Exportar relatório PDF do paciente
- [ ] Cadastro/edição de pacientes pelo enfermeiro
- [ ] Notificações push do navegador (Notification API)
- [ ] Integração FHIR com prontuários reais
- [ ] Migração para backend real (NestJS + PostgreSQL + TimescaleDB + MQTT)

---

## 👥 Créditos — Grupo 4

| Integrante | Função |
|---|---|
| Geovana Agatha  | Enfermagem |
| Roxane Souza    | Enfermagem |
| Alan Jhemison   | Enfermagem |
| Alice Lima      | Enfermagem |

Curso de Enfermagem · 2026
