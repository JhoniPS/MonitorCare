/**
 * mockdb.js — “Banco de dados” em memória do MonitorCare.
 *
 * Simula, no front-end, as 9 entidades descritas no documento de arquitetura
 * (PostgreSQL + TimescaleDB). Os dados ficam em memória durante a sessão e
 * persistem no localStorage para o que faz sentido (alertas, notificações,
 * intervenções, auditoria).
 *
 * Como o GitHub Pages não permite banco real, esta camada serve para
 *   1) tornar a estrutura didática (estudante consegue ver tabelas e relações);
 *   2) centralizar o acesso a dados (todas as páginas leem daqui).
 *
 * Entidades modeladas (1:1 com o schema do documento):
 *   - usuarios            (PACIENTE / ENFERMEIRO / MEDICO / ADMIN)
 *   - pacientes
 *   - dispositivos        (smartwatch, oxímetro, tensiômetro, glicosímetro)
 *   - medicoes            (hypertable conceitual — séries temporais)
 *   - alertas
 *   - notificacoes        (push, e-mail, SMS, WhatsApp)
 *   - planos_cuidado
 *   - teleconsultas
 *   - auditoria           (log LGPD de ações sensíveis)
 */

import { gerarId } from "./utils.js";

// ---------- SEED: usuários ----------
// senha_hash simula um bcrypt — a "senha pura" para a demo é '123456' para todos
// os usuários. Em produção isso jamais ficaria no front-end.
const SENHA_HASH_DEMO = "$2b$10$demo.hash.fake.para.fins.didaticos.do.grupo4";
const _usuarios = [
  // ------- Pacientes -------
  { id: "u-p1",  nome: "Antônio Silva",     cpf: "111.111.111-11", email: "antonio@exemplo.com",  senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 91111-1111", data_nascimento: "1953-04-12", ativo: true },
  { id: "u-p2",  nome: "Maria Oliveira",    cpf: "222.222.222-22", email: "maria@exemplo.com",    senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 92222-2222", data_nascimento: "1967-08-30", ativo: true },
  { id: "u-p3",  nome: "Carlos Mendes",     cpf: "333.333.333-33", email: "carlos@exemplo.com",   senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 93333-3333", data_nascimento: "1980-02-05", ativo: true },
  { id: "u-p4",  nome: "Helena Souza",      cpf: "444.000.111-22", email: "helena@exemplo.com",   senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 94000-1111", data_nascimento: "1947-06-18", ativo: true },
  { id: "u-p5",  nome: "José Almeida",      cpf: "555.000.222-33", email: "jose@exemplo.com",     senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 95000-2222", data_nascimento: "1960-11-04", ativo: true },
  { id: "u-p6",  nome: "Beatriz Costa",     cpf: "666.000.333-44", email: "beatriz@exemplo.com",  senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 96000-3333", data_nascimento: "1997-03-25", ativo: true },
  { id: "u-p7",  nome: "Patrícia Lima",     cpf: "777.000.444-55", email: "patriciap@exemplo.com",senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 97000-4444", data_nascimento: "1990-09-09", ativo: true },
  { id: "u-p8",  nome: "Roberto Vieira",    cpf: "888.000.555-66", email: "roberto@exemplo.com",  senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 98000-5555", data_nascimento: "1943-12-01", ativo: true },
  { id: "u-p9",  nome: "Lúcia Ferreira",    cpf: "999.000.666-77", email: "lucia@exemplo.com",    senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 99000-6666", data_nascimento: "1973-07-14", ativo: true },
  { id: "u-p10", nome: "Daniel Reis",       cpf: "101.000.777-88", email: "daniel@exemplo.com",   senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 90100-7777", data_nascimento: "1957-01-30", ativo: true },
  { id: "u-p11", nome: "Camila Santos",     cpf: "112.000.888-99", email: "camila@exemplo.com",   senha_hash: SENHA_HASH_DEMO, perfil: "PACIENTE",   telefone: "(11) 91120-8888", data_nascimento: "1981-05-22", ativo: true },

  // ------- Enfermeiros -------
  { id: "u-e1",  nome: "Enf. Joana Lima",     cpf: "444.444.444-44", email: "joana@monitorcare.io",    senha_hash: SENHA_HASH_DEMO, perfil: "ENFERMEIRO", telefone: "(11) 94444-4444", data_nascimento: "1988-11-20", coren: "COREN-SP 123.456", ativo: true },
  { id: "u-e2",  nome: "Enf. Rafael Pinto",   cpf: "445.445.445-45", email: "rafael@monitorcare.io",   senha_hash: SENHA_HASH_DEMO, perfil: "ENFERMEIRO", telefone: "(11) 94445-5555", data_nascimento: "1985-02-14", coren: "COREN-SP 234.567", ativo: true },
  { id: "u-e3",  nome: "Enf. Patricia Gomes", cpf: "446.446.446-46", email: "patriciag@monitorcare.io",senha_hash: SENHA_HASH_DEMO, perfil: "ENFERMEIRO", telefone: "(21) 94446-6666", data_nascimento: "1991-08-07", coren: "COREN-RJ 345.678", ativo: true },

  // ------- Médicos -------
  { id: "u-m1",  nome: "Dr. Ricardo Souza",   cpf: "555.555.555-55", email: "ricardo@monitorcare.io",  senha_hash: SENHA_HASH_DEMO, perfil: "MEDICO",     telefone: "(11) 95555-5555", data_nascimento: "1975-09-01", crm: "CRM-SP 78.910",  ativo: true },
  { id: "u-m2",  nome: "Dra. Fernanda Lima",  cpf: "556.556.556-56", email: "fernanda@monitorcare.io", senha_hash: SENHA_HASH_DEMO, perfil: "MEDICO",     telefone: "(11) 95556-6666", data_nascimento: "1978-04-22", crm: "CRM-SP 89.012",  ativo: true },
  { id: "u-m3",  nome: "Dr. Marcelo Cardoso", cpf: "557.557.557-57", email: "marcelo@monitorcare.io",  senha_hash: SENHA_HASH_DEMO, perfil: "MEDICO",     telefone: "(21) 95557-7777", data_nascimento: "1970-12-10", crm: "CRM-RJ 90.123",  ativo: true },

  // ------- Admin -------
  { id: "u-a1",  nome: "Admin Sistema",       cpf: "666.666.666-66", email: "admin@monitorcare.io",    senha_hash: SENHA_HASH_DEMO, perfil: "ADMIN",      telefone: "(11) 96666-6666", data_nascimento: "1990-01-01", ativo: true }
];

// Senha em texto plano para a demo (mostrada na tela de login).
export const SENHA_DEMO = "123456";

/** Verifica email/senha contra os mocks. Retorna o usuário ou null. */
export function autenticar(email, senha) {
  if (senha !== SENHA_DEMO) return null;
  return _usuarios.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.ativo) || null;
}

// ---------- SEED: pacientes ----------
const _pacientes = [
  {
    id: "p1",
    usuario_id: "u-p1",
    enfermeiro_responsavel_id: "u-e1",
    medico_responsavel_id: "u-m1",
    perfil_clinico: "IDOSO",
    cartao_sus: "898 0000 1111 2222",
    endereco: { logradouro: "Rua das Acácias, 120", bairro: "Vila Mariana", cidade: "São Paulo", uf: "SP", cep: "04101-000" },
    contato_emergencia: { nome: "Joana Silva (filha)", telefone: "(11) 91234-5678" },
    alergias: "Penicilina",
    comorbidades: ["Hipertensão Arterial Sistêmica", "Diabetes Mellitus Tipo 2"],
    medicamentos_uso: [
      { nome: "Losartana 50mg", posologia: "1 cp 8h e 20h" },
      { nome: "Metformina 850mg", posologia: "1 cp após café e jantar" }
    ],
    // Faixas personalizadas para a simulação
    faixas: {
      fc:        { min: 60, max: 95 },
      spo2:      { min: 94, max: 100 },
      sistolica: { min: 110, max: 135 },
      diastolica:{ min: 70, max: 85 },
      glicemia:  { min: 80, max: 160 }
    },
    foto: "https://ui-avatars.com/api/?name=Antonio+Silva&background=0EA5E9&color=fff"
  },
  {
    id: "p2",
    usuario_id: "u-p2",
    enfermeiro_responsavel_id: "u-e1",
    medico_responsavel_id: "u-m1",
    perfil_clinico: "POS_OPERATORIO",
    cartao_sus: "898 0000 3333 4444",
    endereco: { logradouro: "Av. Brasil, 980, ap. 32", bairro: "Higienópolis", cidade: "São Paulo", uf: "SP", cep: "01230-100" },
    contato_emergencia: { nome: "Pedro Oliveira (filho)", telefone: "(11) 99876-5432" },
    alergias: "—",
    comorbidades: ["Pós-operatório de cirurgia cardíaca (7º dia)"],
    medicamentos_uso: [
      { nome: "AAS 100mg", posologia: "1 cp pela manhã" },
      { nome: "Carvedilol 25mg", posologia: "1 cp 12h em 12h" }
    ],
    faixas: {
      fc:        { min: 60, max: 100 },
      spo2:      { min: 95, max: 100 },
      sistolica: { min: 100, max: 130 },
      diastolica:{ min: 60, max: 80 },
      glicemia:  { min: 70, max: 140 }
    },
    foto: "https://ui-avatars.com/api/?name=Maria+Oliveira&background=EC4899&color=fff"
  },
  {
    id: "p3",
    usuario_id: "u-p3",
    enfermeiro_responsavel_id: "u-e1",
    medico_responsavel_id: "u-m1",
    perfil_clinico: "CRONICO",
    cartao_sus: "898 0000 5555 6666",
    endereco: { logradouro: "Rua das Palmeiras, 45", bairro: "Pinheiros", cidade: "São Paulo", uf: "SP", cep: "05421-000" },
    contato_emergencia: { nome: "Ana Mendes (esposa)", telefone: "(11) 98765-4321" },
    alergias: "Dipirona",
    comorbidades: ["DPOC GOLD III", "Insuficiência Cardíaca classe II"],
    medicamentos_uso: [
      { nome: "Salbutamol spray", posologia: "2 jatos se dispneia" },
      { nome: "Furosemida 40mg", posologia: "1 cp pela manhã" }
    ],
    faixas: {
      fc:        { min: 65, max: 105 },
      spo2:      { min: 92, max: 100 }, // mais tolerante por DPOC
      sistolica: { min: 110, max: 140 },
      diastolica:{ min: 70, max: 90 },
      glicemia:  { min: 70, max: 140 }
    },
    foto: "https://ui-avatars.com/api/?name=Carlos+Mendes&background=14B8A6&color=fff"
  },
  {
    id: "p4",
    usuario_id: "u-p4",
    enfermeiro_responsavel_id: "u-e1",
    medico_responsavel_id: "u-m1",
    perfil_clinico: "IDOSO",
    cartao_sus: "898 0000 7777 0001",
    endereco: { logradouro: "Rua Doce Lar, 88", bairro: "Tatuapé", cidade: "São Paulo", uf: "SP", cep: "03075-000" },
    contato_emergencia: { nome: "Lucas Souza (neto)", telefone: "(11) 97000-0001" },
    alergias: "—",
    comorbidades: ["Doença de Alzheimer (leve)", "Hipertensão Arterial Sistêmica"],
    medicamentos_uso: [
      { nome: "Donepezila 5mg", posologia: "1 cp à noite" },
      { nome: "Enalapril 10mg", posologia: "1 cp 12h em 12h" }
    ],
    faixas: {
      fc:        { min: 60, max: 90 },
      spo2:      { min: 94, max: 100 },
      sistolica: { min: 110, max: 140 },
      diastolica:{ min: 70, max: 85 },
      glicemia:  { min: 75, max: 145 }
    },
    foto: "https://ui-avatars.com/api/?name=Helena+Souza&background=A855F7&color=fff"
  },
  {
    id: "p5",
    usuario_id: "u-p5",
    enfermeiro_responsavel_id: "u-e2",
    medico_responsavel_id: "u-m3",
    perfil_clinico: "CRONICO",
    cartao_sus: "898 0000 7777 0002",
    endereco: { logradouro: "Av. Independência, 1.220", bairro: "Vila Madalena", cidade: "São Paulo", uf: "SP", cep: "05435-010" },
    contato_emergencia: { nome: "Sofia Almeida (filha)", telefone: "(11) 97000-0002" },
    alergias: "Iodo",
    comorbidades: ["Doença Renal Crônica estágio 4", "Hipertensão refratária"],
    medicamentos_uso: [
      { nome: "Anlodipino 10mg", posologia: "1 cp pela manhã" },
      { nome: "Furosemida 40mg", posologia: "1 cp pela manhã" },
      { nome: "Bicarbonato 500mg", posologia: "1 cp 8h, 14h e 20h" }
    ],
    faixas: {
      fc:        { min: 60, max: 95 },
      spo2:      { min: 94, max: 100 },
      sistolica: { min: 110, max: 145 },
      diastolica:{ min: 70, max: 90 },
      glicemia:  { min: 70, max: 140 }
    },
    foto: "https://ui-avatars.com/api/?name=Jose+Almeida&background=F59E0B&color=fff"
  },
  {
    id: "p6",
    usuario_id: "u-p6",
    enfermeiro_responsavel_id: "u-e1",
    medico_responsavel_id: "u-m1",
    perfil_clinico: "GESTANTE_RISCO",
    cartao_sus: "898 0000 7777 0003",
    endereco: { logradouro: "Av. das Acácias, 200", bairro: "Botafogo", cidade: "Rio de Janeiro", uf: "RJ", cep: "22250-040" },
    contato_emergencia: { nome: "Pedro Costa (esposo)", telefone: "(21) 97000-0003" },
    alergias: "Sulfa",
    comorbidades: ["Pré-eclâmpsia (32ª semana)"],
    medicamentos_uso: [
      { nome: "Metildopa 250mg", posologia: "1 cp 8h em 8h" },
      { nome: "Ácido fólico 5mg", posologia: "1 cp pela manhã" }
    ],
    faixas: {
      fc:        { min: 65, max: 105 },
      spo2:      { min: 96, max: 100 },
      sistolica: { min: 100, max: 135 },   // alvo restrito por pré-eclâmpsia
      diastolica:{ min: 60, max: 85 },
      glicemia:  { min: 70, max: 130 }
    },
    foto: "https://ui-avatars.com/api/?name=Beatriz+Costa&background=DB2777&color=fff"
  },
  {
    id: "p7",
    usuario_id: "u-p7",
    enfermeiro_responsavel_id: "u-e3",
    medico_responsavel_id: "u-m2",
    perfil_clinico: "GESTANTE_RISCO",
    cartao_sus: "898 0000 7777 0004",
    endereco: { logradouro: "Rua das Margaridas, 33", bairro: "Mooca", cidade: "São Paulo", uf: "SP", cep: "03110-000" },
    contato_emergencia: { nome: "Hugo Lima (esposo)", telefone: "(11) 97000-0004" },
    alergias: "—",
    comorbidades: ["Diabetes Gestacional (28ª semana)"],
    medicamentos_uso: [
      { nome: "Insulina NPH 10UI", posologia: "Subcutâneo manhã e noite" },
      { nome: "Ácido fólico 5mg", posologia: "1 cp pela manhã" }
    ],
    faixas: {
      fc:        { min: 65, max: 105 },
      spo2:      { min: 96, max: 100 },
      sistolica: { min: 100, max: 130 },
      diastolica:{ min: 60, max: 80 },
      glicemia:  { min: 70, max: 130 }     // controle rígido
    },
    foto: "https://ui-avatars.com/api/?name=Patricia+Lima&background=F472B6&color=fff"
  },
  {
    id: "p8",
    usuario_id: "u-p8",
    enfermeiro_responsavel_id: "u-e1",
    medico_responsavel_id: "u-m1",
    perfil_clinico: "PALIATIVO",
    cartao_sus: "898 0000 7777 0005",
    endereco: { logradouro: "Rua das Hortênsias, 18", bairro: "Perdizes", cidade: "São Paulo", uf: "SP", cep: "05011-000" },
    contato_emergencia: { nome: "Clara Vieira (filha)", telefone: "(11) 97000-0005" },
    alergias: "Morfina (intolerância gástrica)",
    comorbidades: ["Câncer de pulmão estágio IV", "Caquexia"],
    medicamentos_uso: [
      { nome: "Tramadol 50mg", posologia: "1 cp 8h em 8h" },
      { nome: "Dexametasona 4mg", posologia: "1 cp pela manhã" },
      { nome: "Lorazepam 1mg", posologia: "1 cp à noite" }
    ],
    faixas: {
      fc:        { min: 60, max: 105 },
      spo2:      { min: 88, max: 100 },    // mais tolerante por neoplasia
      sistolica: { min: 90, max: 140 },
      diastolica:{ min: 55, max: 85 },
      glicemia:  { min: 70, max: 160 }
    },
    foto: "https://ui-avatars.com/api/?name=Roberto+Vieira&background=64748B&color=fff"
  },
  {
    id: "p9",
    usuario_id: "u-p9",
    enfermeiro_responsavel_id: "u-e2",
    medico_responsavel_id: "u-m3",
    perfil_clinico: "POS_OPERATORIO",
    cartao_sus: "898 0000 7777 0006",
    endereco: { logradouro: "Rua das Camélias, 90", bairro: "Vila Olímpia", cidade: "São Paulo", uf: "SP", cep: "04547-000" },
    contato_emergencia: { nome: "Eduardo Ferreira (esposo)", telefone: "(11) 97000-0006" },
    alergias: "—",
    comorbidades: ["Pós-operatório de cirurgia bariátrica (3ª semana)"],
    medicamentos_uso: [
      { nome: "Omeprazol 40mg", posologia: "1 cp em jejum" },
      { nome: "Polivitamínico", posologia: "1 cp pela manhã" }
    ],
    faixas: {
      fc:        { min: 60, max: 100 },
      spo2:      { min: 95, max: 100 },
      sistolica: { min: 100, max: 130 },
      diastolica:{ min: 60, max: 80 },
      glicemia:  { min: 70, max: 140 }
    },
    foto: "https://ui-avatars.com/api/?name=Lucia+Ferreira&background=10B981&color=fff"
  },
  {
    id: "p10",
    usuario_id: "u-p10",
    enfermeiro_responsavel_id: "u-e1",
    medico_responsavel_id: "u-m2",
    perfil_clinico: "IDOSO",
    cartao_sus: "898 0000 7777 0007",
    endereco: { logradouro: "Av. Brigadeiro, 745", bairro: "Jardim Paulista", cidade: "São Paulo", uf: "SP", cep: "01404-000" },
    contato_emergencia: { nome: "Isabel Reis (esposa)", telefone: "(11) 97000-0007" },
    alergias: "AAS",
    comorbidades: ["AVC isquêmico recente (4 semanas)", "Fibrilação Atrial crônica"],
    medicamentos_uso: [
      { nome: "Rivaroxabana 20mg", posologia: "1 cp pela manhã" },
      { nome: "Sinvastatina 40mg", posologia: "1 cp à noite" },
      { nome: "Losartana 50mg", posologia: "1 cp 12h em 12h" }
    ],
    faixas: {
      fc:        { min: 55, max: 95 },     // FA controlada
      spo2:      { min: 94, max: 100 },
      sistolica: { min: 110, max: 140 },
      diastolica:{ min: 70, max: 90 },
      glicemia:  { min: 75, max: 145 }
    },
    foto: "https://ui-avatars.com/api/?name=Daniel+Reis&background=3B82F6&color=fff"
  },
  {
    id: "p11",
    usuario_id: "u-p11",
    enfermeiro_responsavel_id: "u-e3",
    medico_responsavel_id: "u-m3",
    perfil_clinico: "CRONICO",
    cartao_sus: "898 0000 7777 0008",
    endereco: { logradouro: "Rua das Tulipas, 51", bairro: "Pinheiros", cidade: "São Paulo", uf: "SP", cep: "05426-040" },
    contato_emergencia: { nome: "Henrique Santos (irmão)", telefone: "(11) 97000-0008" },
    alergias: "Penicilina, ibuprofeno",
    comorbidades: ["Asma grave persistente", "Hipertensão Arterial Sistêmica"],
    medicamentos_uso: [
      { nome: "Budesonida + Formoterol", posologia: "1 inalação 12h em 12h" },
      { nome: "Losartana 50mg", posologia: "1 cp pela manhã" },
      { nome: "Montelucaste 10mg", posologia: "1 cp à noite" }
    ],
    faixas: {
      fc:        { min: 60, max: 100 },
      spo2:      { min: 95, max: 100 },    // sensível por asma
      sistolica: { min: 110, max: 140 },
      diastolica:{ min: 70, max: 90 },
      glicemia:  { min: 70, max: 140 }
    },
    foto: "https://ui-avatars.com/api/?name=Camila+Santos&background=06B6D4&color=fff"
  }
];

// ---------- SEED: dispositivos ----------
const _dispositivos = [
  { id: "d-1", paciente_id: "p1", tipo: "SMARTWATCH",   fabricante: "Apple",   modelo: "Watch SE",      numero_serie: "AW-SE-998812", mac_address: "AA:BB:CC:11:22:33", bateria: 78, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 2 },
  { id: "d-2", paciente_id: "p1", tipo: "TENSIOMETRO",  fabricante: "Omron",   modelo: "HEM-7320",      numero_serie: "OM-7320-44211", mac_address: "AA:BB:CC:44:55:66", bateria: 64, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 5 },
  { id: "d-3", paciente_id: "p1", tipo: "GLICOSIMETRO", fabricante: "Accu-Chek",modelo: "Guide Me",     numero_serie: "AC-G-12389",   mac_address: "AA:BB:CC:77:88:99", bateria: 42, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 30 },

  { id: "d-4", paciente_id: "p2", tipo: "OXIMETRO",     fabricante: "Masimo",   modelo: "MightySat",     numero_serie: "MS-MS-77123",  mac_address: "DD:EE:FF:11:22:33", bateria: 91, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 1 },
  { id: "d-5", paciente_id: "p2", tipo: "TENSIOMETRO",  fabricante: "Omron",    modelo: "HEM-7320",      numero_serie: "OM-7320-44312",mac_address: "DD:EE:FF:44:55:66", bateria: 88, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 3 },
  { id: "d-6", paciente_id: "p2", tipo: "SMARTWATCH",   fabricante: "Samsung",  modelo: "Galaxy Watch 6",numero_serie: "GW6-998877",   mac_address: "DD:EE:FF:77:88:99", bateria: 55, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 1 },

  { id: "d-7", paciente_id: "p3", tipo: "OXIMETRO",     fabricante: "Nonin",    modelo: "3230",          numero_serie: "NO-3230-12099",mac_address: "11:22:33:AA:BB:CC", bateria: 70, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 1 },
  { id: "d-8", paciente_id: "p3", tipo: "TENSIOMETRO",  fabricante: "Microlife",modelo: "BP A6 PC",      numero_serie: "ML-BPA6-3030", mac_address: "11:22:33:DD:EE:FF", bateria: 35, status: "BATERIA_BAIXA", ultima_conexao: Date.now() - 1000 * 60 * 12 },

  // p4 — Helena (idoso, Alzheimer + HAS)
  { id: "d-9",  paciente_id: "p4",  tipo: "TENSIOMETRO",  fabricante: "Omron",     modelo: "HEM-7124",      numero_serie: "OM-7124-44501", mac_address: "B1:01:01:01:01:01", bateria: 82, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 4 },
  { id: "d-10", paciente_id: "p4",  tipo: "SMARTWATCH",   fabricante: "Xiaomi",    modelo: "Mi Band 8",     numero_serie: "MB8-99880",     mac_address: "B1:01:02:02:02:02", bateria: 67, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 2 },

  // p5 — José (DRC + HAS refratária)
  { id: "d-11", paciente_id: "p5",  tipo: "TENSIOMETRO",  fabricante: "Microlife", modelo: "BP A2 Basic",   numero_serie: "ML-BPA2-12345", mac_address: "B1:02:01:01:01:01", bateria: 71, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 6 },
  { id: "d-12", paciente_id: "p5",  tipo: "GLICOSIMETRO", fabricante: "OneTouch",  modelo: "Ultra Mini",    numero_serie: "OT-UM-77881",   mac_address: "B1:02:02:02:02:02", bateria: 30, status: "BATERIA_BAIXA", ultima_conexao: Date.now() - 1000 * 60 * 22 },
  { id: "d-13", paciente_id: "p5",  tipo: "OXIMETRO",     fabricante: "Contec",    modelo: "CMS50D",        numero_serie: "CT-CMS50-2222", mac_address: "B1:02:03:03:03:03", bateria: 58, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 8 },

  // p6 — Beatriz (gestante pré-eclâmpsia)
  { id: "d-14", paciente_id: "p6",  tipo: "TENSIOMETRO",  fabricante: "Omron",     modelo: "HEM-7320",      numero_serie: "OM-7320-55512", mac_address: "B1:03:01:01:01:01", bateria: 94, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 1 },
  { id: "d-15", paciente_id: "p6",  tipo: "SMARTWATCH",   fabricante: "Garmin",    modelo: "Venu 2S",       numero_serie: "GV2-66677",     mac_address: "B1:03:02:02:02:02", bateria: 89, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 1 },

  // p7 — Patrícia (gestante DM gestacional)
  { id: "d-16", paciente_id: "p7",  tipo: "GLICOSIMETRO", fabricante: "Accu-Chek", modelo: "Performa",      numero_serie: "AC-PF-13579",   mac_address: "B1:04:01:01:01:01", bateria: 76, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 3 },
  { id: "d-17", paciente_id: "p7",  tipo: "TENSIOMETRO",  fabricante: "Omron",     modelo: "HEM-7124",      numero_serie: "OM-7124-99001", mac_address: "B1:04:02:02:02:02", bateria: 65, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 5 },

  // p8 — Roberto (paliativo)
  { id: "d-18", paciente_id: "p8",  tipo: "OXIMETRO",     fabricante: "Nonin",     modelo: "WristOx 3150",  numero_serie: "NO-WO-11221",   mac_address: "B1:05:01:01:01:01", bateria: 49, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 2 },
  { id: "d-19", paciente_id: "p8",  tipo: "TENSIOMETRO",  fabricante: "Microlife", modelo: "BP A2 Basic",   numero_serie: "ML-BPA2-44321", mac_address: "B1:05:02:02:02:02", bateria: 53, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 7 },

  // p9 — Lúcia (pós-bariátrica)
  { id: "d-20", paciente_id: "p9",  tipo: "SMARTWATCH",   fabricante: "Apple",     modelo: "Watch Series 9",numero_serie: "AW-S9-2024A",   mac_address: "B1:06:01:01:01:01", bateria: 84, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 1 },
  { id: "d-21", paciente_id: "p9",  tipo: "GLICOSIMETRO", fabricante: "FreeStyle", modelo: "Libre 2",       numero_serie: "FS-L2-30005",   mac_address: "B1:06:02:02:02:02", bateria: 73, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 9 },

  // p10 — Daniel (AVC + FA)
  { id: "d-22", paciente_id: "p10", tipo: "TENSIOMETRO",  fabricante: "Omron",     modelo: "HEM-9210T",     numero_serie: "OM-9210-87654", mac_address: "B1:07:01:01:01:01", bateria: 62, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 4 },
  { id: "d-23", paciente_id: "p10", tipo: "SMARTWATCH",   fabricante: "Fitbit",    modelo: "Charge 6",      numero_serie: "FB-C6-44455",   mac_address: "B1:07:02:02:02:02", bateria: 22, status: "BATERIA_BAIXA", ultima_conexao: Date.now() - 1000 * 60 * 14 },

  // p11 — Camila (asma + HAS)
  { id: "d-24", paciente_id: "p11", tipo: "OXIMETRO",     fabricante: "Masimo",    modelo: "MightySat",     numero_serie: "MS-MS-99887",   mac_address: "B1:08:01:01:01:01", bateria: 80, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 1 },
  { id: "d-25", paciente_id: "p11", tipo: "TENSIOMETRO",  fabricante: "Microlife", modelo: "BP A6 PC",      numero_serie: "ML-BPA6-77123", mac_address: "B1:08:02:02:02:02", bateria: 68, status: "ATIVO", ultima_conexao: Date.now() - 1000 * 60 * 6 }
];

// ---------- SEED: planos de cuidado ----------
const _planos = [
  {
    id: "pc-1", paciente_id: "p1", enfermeiro_id: "u-e1",
    diagnostico_enfermagem: "Risco de glicemia instável relacionado ao Diabetes Mellitus tipo 2.",
    objetivos: "Manter glicemia capilar entre 80–160 mg/dL e PA < 140/90 mmHg.",
    intervencoes: [
      "Aferir glicemia capilar 2x/dia",
      "Reforçar adesão à dieta hipossódica",
      "Estimular caminhada 30 min/dia"
    ],
    parametros_alerta: { fc: { min: 60, max: 95 }, sistolica: { min: 110, max: 135 } },
    data_inicio: "2026-04-15", data_fim: null, status: "ATIVO"
  },
  {
    id: "pc-2", paciente_id: "p2", enfermeiro_id: "u-e1",
    diagnostico_enfermagem: "Risco de débito cardíaco diminuído relacionado ao pós-operatório cardíaco.",
    objetivos: "Recuperação cardiovascular sem complicações na 1ª semana pós-cirúrgica.",
    intervencoes: [
      "Monitorar PA e FC a cada 4h",
      "Observar sinais de infecção da ferida operatória",
      "Estimular exercícios respiratórios"
    ],
    parametros_alerta: { sistolica: { min: 100, max: 130 } },
    data_inicio: "2026-05-05", data_fim: "2026-05-30", status: "ATIVO"
  },
  {
    id: "pc-3", paciente_id: "p3", enfermeiro_id: "u-e1",
    diagnostico_enfermagem: "Padrão respiratório ineficaz relacionado à DPOC.",
    objetivos: "SpO₂ ≥ 92% em repouso. Reduzir exacerbações.",
    intervencoes: [
      "Treinar uso correto do inalador",
      "Monitorar SpO₂ 4x/dia",
      "Identificar fatores desencadeantes de dispneia"
    ],
    parametros_alerta: { spo2: { min: 92, max: 100 } },
    data_inicio: "2026-03-01", data_fim: null, status: "ATIVO"
  },
  {
    id: "pc-4", paciente_id: "p4", enfermeiro_id: "u-e2",
    diagnostico_enfermagem: "Risco de queda relacionado a Alzheimer leve e hipertensão.",
    objetivos: "Manter ambiente seguro e PA dentro da faixa-alvo (< 140/85 mmHg).",
    intervencoes: [
      "Avaliar cognição mensalmente",
      "Orientar cuidador familiar sobre prevenção de quedas",
      "Aferir PA 2x/dia"
    ],
    parametros_alerta: { sistolica: { min: 110, max: 140 } },
    data_inicio: "2026-02-10", data_fim: null, status: "ATIVO"
  },
  {
    id: "pc-5", paciente_id: "p5", enfermeiro_id: "u-e2",
    diagnostico_enfermagem: "Risco de progressão da Doença Renal Crônica.",
    objetivos: "Retardar progressão e manter PA < 130/80 mmHg.",
    intervencoes: [
      "Aferir PA diariamente",
      "Reforçar dieta hipossódica e restrição de potássio",
      "Avaliar sinais de retenção hídrica"
    ],
    parametros_alerta: { sistolica: { min: 110, max: 145 } },
    data_inicio: "2025-11-20", data_fim: null, status: "ATIVO"
  },
  {
    id: "pc-6", paciente_id: "p6", enfermeiro_id: "u-e3",
    diagnostico_enfermagem: "Risco de eclâmpsia relacionado a hipertensão gestacional.",
    objetivos: "Manter PA < 140/90 mmHg até o parto. Identificar sinais de gravidade precocemente.",
    intervencoes: [
      "Aferir PA 4x/dia",
      "Observar cefaleia, escotomas e epigastralgia",
      "Pesar diariamente para detectar edema progressivo"
    ],
    parametros_alerta: { sistolica: { min: 100, max: 135 }, diastolica: { min: 60, max: 85 } },
    data_inicio: "2026-04-01", data_fim: "2026-07-15", status: "ATIVO"
  },
  {
    id: "pc-7", paciente_id: "p7", enfermeiro_id: "u-e3",
    diagnostico_enfermagem: "Risco de descontrole glicêmico relacionado ao Diabetes Gestacional.",
    objetivos: "Glicemia em jejum < 95 mg/dL e pós-prandial < 130 mg/dL.",
    intervencoes: [
      "Aferir glicemia capilar 6x/dia",
      "Orientar dieta fracionada com baixo índice glicêmico",
      "Acompanhar uso da insulina prescrita"
    ],
    parametros_alerta: { glicemia: { min: 70, max: 130 } },
    data_inicio: "2026-03-20", data_fim: "2026-07-20", status: "ATIVO"
  },
  {
    id: "pc-8", paciente_id: "p8", enfermeiro_id: "u-e1",
    diagnostico_enfermagem: "Dor crônica e ansiedade relacionadas à neoplasia em estágio avançado.",
    objetivos: "Conforto, alívio dos sintomas e dignidade no fim da vida.",
    intervencoes: [
      "Avaliar dor pela escala visual 6x/dia",
      "Apoio espiritual e psicológico à família",
      "Ajustar analgesia conforme prescrição médica"
    ],
    parametros_alerta: { spo2: { min: 88, max: 100 } },
    data_inicio: "2026-04-25", data_fim: null, status: "ATIVO"
  },
  {
    id: "pc-9", paciente_id: "p9", enfermeiro_id: "u-e3",
    diagnostico_enfermagem: "Risco de deficiência nutricional relacionado ao pós-operatório bariátrico.",
    objetivos: "Reposição vitamínica adequada e cicatrização sem complicações.",
    intervencoes: [
      "Orientar reintrodução alimentar gradual",
      "Monitorar sinais de deficiência (ferro, B12, cálcio)",
      "Observar a ferida operatória diariamente"
    ],
    parametros_alerta: {},
    data_inicio: "2026-04-22", data_fim: "2026-08-22", status: "ATIVO"
  },
  {
    id: "pc-10", paciente_id: "p10", enfermeiro_id: "u-e2",
    diagnostico_enfermagem: "Risco de novo AVC em paciente com fibrilação atrial.",
    objetivos: "Adesão ao anticoagulante e PA controlada (< 140/90 mmHg).",
    intervencoes: [
      "Reforçar uso diário da rivaroxabana",
      "Avaliar sinais focais a cada visita",
      "Iniciar fisioterapia de reabilitação motora"
    ],
    parametros_alerta: { sistolica: { min: 110, max: 140 }, fc: { min: 55, max: 95 } },
    data_inicio: "2026-04-12", data_fim: null, status: "ATIVO"
  },
  {
    id: "pc-11", paciente_id: "p11", enfermeiro_id: "u-e3",
    diagnostico_enfermagem: "Risco de exacerbação asmática e mau controle da PA.",
    objetivos: "SpO₂ ≥ 95% em repouso, PA < 140/90 mmHg, sem crises noturnas.",
    intervencoes: [
      "Treinar técnica inalatória",
      "Aferir PA 2x/dia",
      "Identificar e remover gatilhos ambientais"
    ],
    parametros_alerta: { spo2: { min: 95, max: 100 } },
    data_inicio: "2026-01-15", data_fim: null, status: "ATIVO"
  }
];

// ---------- SEED: teleconsultas ----------
const _teleconsultas = [
  { id: "t-1", paciente_id: "p1",  profissional_id: "u-m1", data_hora: "2026-05-15T14:00:00", duracao_min: 30, sala_virtual: "https://meet.monitorcare.io/sala-101", status: "AGENDADA",  anotacoes: "Avaliar ajuste de losartana." },
  { id: "t-2", paciente_id: "p2",  profissional_id: "u-e1", data_hora: "2026-05-14T10:30:00", duracao_min: 20, sala_virtual: "https://meet.monitorcare.io/sala-102", status: "AGENDADA",  anotacoes: "Retorno pós-op 8º dia." },
  { id: "t-3", paciente_id: "p3",  profissional_id: "u-m1", data_hora: "2026-05-08T16:00:00", duracao_min: 25, sala_virtual: "https://meet.monitorcare.io/sala-103", status: "REALIZADA", anotacoes: "Paciente estável; manter conduta.", prescricao: { medicamento: "Salbutamol", instrucao: "Manter SOS" } },
  { id: "t-4", paciente_id: "p4",  profissional_id: "u-m1", data_hora: "2026-05-16T09:00:00", duracao_min: 30, sala_virtual: "https://meet.monitorcare.io/sala-104", status: "AGENDADA",  anotacoes: "Reavaliar terapia para Alzheimer + medida da PA." },
  { id: "t-5", paciente_id: "p5",  profissional_id: "u-m3", data_hora: "2026-05-18T15:30:00", duracao_min: 45, sala_virtual: "https://meet.monitorcare.io/sala-105", status: "AGENDADA",  anotacoes: "Discussão nefrológica — função renal e PA." },
  { id: "t-6", paciente_id: "p6",  profissional_id: "u-m1", data_hora: "2026-05-13T11:00:00", duracao_min: 25, sala_virtual: "https://meet.monitorcare.io/sala-106", status: "AGENDADA",  anotacoes: "Pré-natal de risco — 32ª semana." },
  { id: "t-7", paciente_id: "p7",  profissional_id: "u-m2", data_hora: "2026-05-17T08:30:00", duracao_min: 30, sala_virtual: "https://meet.monitorcare.io/sala-107", status: "AGENDADA",  anotacoes: "Diabetes gestacional — ajuste de insulina." },
  { id: "t-8", paciente_id: "p8",  profissional_id: "u-m1", data_hora: "2026-05-12T17:00:00", duracao_min: 40, sala_virtual: "https://meet.monitorcare.io/sala-108", status: "REALIZADA", anotacoes: "Cuidados paliativos — ajuste de tramadol; família orientada." },
  { id: "t-9", paciente_id: "p9",  profissional_id: "u-m3", data_hora: "2026-05-21T13:00:00", duracao_min: 30, sala_virtual: "https://meet.monitorcare.io/sala-109", status: "AGENDADA",  anotacoes: "Retorno pós-bariátrica 4ª semana." },
  { id: "t-10",paciente_id: "p10", profissional_id: "u-m2", data_hora: "2026-05-19T10:00:00", duracao_min: 35, sala_virtual: "https://meet.monitorcare.io/sala-110", status: "AGENDADA",  anotacoes: "Pós-AVC — avaliação neurológica + INR." },
  { id: "t-11",paciente_id: "p11", profissional_id: "u-m3", data_hora: "2026-05-20T16:30:00", duracao_min: 25, sala_virtual: "https://meet.monitorcare.io/sala-111", status: "AGENDADA",  anotacoes: "Asma — revisar técnica do inalador." }
];

// ---------- Chaves localStorage ----------
const CH = {
  alertas:         "monitorcare_alertas",
  intervencoes:    "monitorcare_intervencoes",
  notificacoes:    "monitorcare_notificacoes",
  auditoria:       "monitorcare_auditoria",
  config:          "monitorcare_config",
  dispositivos:    "monitorcare_dispositivos_estado",
  medicacoes_add:  "monitorcare_medicacoes_extras",   // prescrições adicionais
  planos:          "monitorcare_planos_estado",       // overrides de planos
  medicoes_man:    "monitorcare_medicoes_manuais"     // auto-aferições do paciente
};

function lerLS(k, padrao) {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; }
  catch { return padrao; }
}
function escreverLS(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* storage cheio */ }
}

// ============================================================================
//  API pública do "banco"
// ============================================================================

// ---------- USUÁRIOS ----------
const CH_USU = "monitorcare_usuarios_estado"; // overrides em localStorage
function _usuarioOverride(u) {
  const o = lerLS(CH_USU, {});
  return o[u.id] ? { ...u, ...o[u.id] } : u;
}
export function listarUsuarios(perfil) {
  const base = perfil ? _usuarios.filter(u => u.perfil === perfil) : _usuarios.slice();
  return base.map(_usuarioOverride);
}
export function obterUsuario(id) {
  const u = _usuarios.find(u => u.id === id);
  return u ? _usuarioOverride(u) : null;
}
/** Atualiza campos seguros de um usuário (status ativo/inativo, telefone, etc.). */
export function atualizarUsuario(id, mudancas) {
  // Bloqueia mudança de campos sensíveis.
  const proibidos = ["id", "cpf", "perfil", "senha_hash"];
  proibidos.forEach(k => { if (k in mudancas) delete mudancas[k]; });
  const overrides = lerLS(CH_USU, {});
  overrides[id] = { ...overrides[id], ...mudancas };
  escreverLS(CH_USU, overrides);
  registrarAuditoria({
    acao: "ATUALIZAR_USUARIO",
    tabela_afetada: "usuario",
    registro_id: id,
    dados_depois: mudancas
  });
}

// ---------- PACIENTES ----------
/** Aplica medicações extras prescritas (vindas do localStorage) ao paciente. */
function _enriquecerPaciente(p) {
  if (!p) return p;
  const extras = lerLS(CH.medicacoes_add, {});
  const adicionais = extras[p.id] || [];
  if (!adicionais.length) return p;
  // Concatena evitando duplicatas pelo nome.
  const existentes = new Set((p.medicamentos_uso || []).map(m => m.nome));
  const merged = (p.medicamentos_uso || []).concat(adicionais.filter(m => !existentes.has(m.nome)));
  return { ...p, medicamentos_uso: merged };
}
export function listarPacientes() {
  return _pacientes.map(_enriquecerPaciente);
}
export function obterPaciente(id) {
  const p = _pacientes.find(p => p.id === id) || _pacientes[0];
  return _enriquecerPaciente(p);
}

/**
 * Adiciona uma medicação ao prontuário do paciente (vinda de uma prescrição).
 * Persiste em localStorage para sobreviver ao reload.
 */
export function adicionarMedicacao(pacienteId, { nome, posologia, prescrito_por = null, prescrito_em = Date.now() }) {
  if (!nome || !posologia) return;
  const extras = lerLS(CH.medicacoes_add, {});
  if (!extras[pacienteId]) extras[pacienteId] = [];
  extras[pacienteId].unshift({ nome, posologia, prescrito_por, prescrito_em });
  escreverLS(CH.medicacoes_add, extras);
  registrarAuditoria({
    usuario_id: prescrito_por,
    acao: "PRESCREVER_MEDICACAO",
    tabela_afetada: "paciente",
    registro_id: pacienteId,
    dados_depois: { nome, posologia }
  });
}
/** Helper: traz o paciente "enriquecido" com nome, idade, condição e equipe. */
export function obterPacienteResumo(id) {
  const p = obterPaciente(id);
  if (!p) return null;
  const usuario = obterUsuario(p.usuario_id);
  const enfermeiro = obterUsuario(p.enfermeiro_responsavel_id);
  const medico = obterUsuario(p.medico_responsavel_id);
  return {
    ...p,
    nome: usuario.nome,
    cpf: usuario.cpf,
    email: usuario.email,
    telefone: usuario.telefone,
    idade: calcularIdade(usuario.data_nascimento),
    condicao: p.comorbidades.join(" + "),
    medicacoes: p.medicamentos_uso.map(m => m.nome),
    enfermeiro: enfermeiro?.nome,
    medico: medico?.nome
  };
}

function calcularIdade(dataNasc) {
  const d = new Date(dataNasc);
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

// ---------- DISPOSITIVOS ----------
export function listarDispositivos(pacienteId) {
  const base = pacienteId ? _dispositivos.filter(d => d.paciente_id === pacienteId) : _dispositivos.slice();
  // Permite que o admin altere bateria/status via localStorage
  const overrides = lerLS(CH.dispositivos, {});
  return base.map(d => overrides[d.id] ? { ...d, ...overrides[d.id] } : d);
}
export function atualizarDispositivo(id, mudancas) {
  const overrides = lerLS(CH.dispositivos, {});
  overrides[id] = { ...overrides[id], ...mudancas };
  escreverLS(CH.dispositivos, overrides);
  registrarAuditoria({
    acao: "ATUALIZAR_DISPOSITIVO",
    tabela_afetada: "dispositivo",
    registro_id: id,
    dados_depois: mudancas
  });
}

/**
 * Atualização leve de dispositivo SEM registrar auditoria, usada pelo decay
 * automático de bateria e pelo refresh de "última conexão" durante a simulação.
 */
export function atualizarDispositivoSilencioso(id, mudancas) {
  const overrides = lerLS(CH.dispositivos, {});
  overrides[id] = { ...overrides[id], ...mudancas };
  escreverLS(CH.dispositivos, overrides);
}

/**
 * Decai a bateria de todos os dispositivos ATIVOS em 1 ponto percentual
 * (com 50% de probabilidade por dispositivo) e ajusta o status para
 * BATERIA_BAIXA quando passar abaixo de 25%. Para o ciclo de cuidado
 * parecer "vivo" mesmo sem que o admin clique nada.
 */
export function decairBaterias() {
  const lista = listarDispositivos();
  lista.forEach(d => {
    if (d.status !== "ATIVO" && d.status !== "BATERIA_BAIXA") return;
    if (Math.random() < 0.5) return;            // só metade dos dispositivos
    const novaBat = Math.max(0, (d.bateria || 0) - 1);
    const novoStatus = novaBat < 25 ? "BATERIA_BAIXA"
                     : novaBat === 0 ? "INATIVO"
                     : d.status === "BATERIA_BAIXA" ? "BATERIA_BAIXA"
                     : "ATIVO";
    atualizarDispositivoSilencioso(d.id, { bateria: novaBat, status: novoStatus });
  });
}

/** Marca todos os dispositivos do paciente como conectados agora. */
export function reportarConexaoDispositivos(pacienteId) {
  listarDispositivos(pacienteId).forEach(d => {
    atualizarDispositivoSilencioso(d.id, { ultima_conexao: Date.now() });
  });
}

// ---------- MEDIÇÕES ----------
/** Apenas memória de sessão; séries longas seriam TimescaleDB. */
const _medicoes = []; // ring buffer simples
export function inserirMedicao(med) {
  _medicoes.push(med);
  if (_medicoes.length > 2000) _medicoes.shift();
}
export function listarMedicoes(filtros = {}) {
  return _medicoes.filter(m => {
    if (filtros.paciente_id && m.paciente_id !== filtros.paciente_id) return false;
    if (filtros.tipo && m.tipo !== filtros.tipo) return false;
    if (filtros.desde && m.tempo < filtros.desde) return false;
    return true;
  });
}

// ---------- ALERTAS ----------
export function salvarAlerta(alerta) {
  const lista = lerLS(CH.alertas, []);
  lista.unshift(alerta);
  if (lista.length > 200) lista.length = 200;
  escreverLS(CH.alertas, lista);
  registrarAuditoria({
    acao: "CRIAR_ALERTA",
    tabela_afetada: "alerta",
    registro_id: alerta.id,
    dados_depois: { severidade: alerta.severidade, tipo: alerta.tipo, paciente_id: alerta.paciente_id }
  });
  return lista;
}
export function listarAlertas(filtros = {}) {
  const todos = lerLS(CH.alertas, []);
  return todos.filter(a => {
    if (filtros.pacienteId && a.paciente_id !== filtros.pacienteId) return false;
    if (filtros.severidade && a.severidade !== filtros.severidade) return false;
    if (filtros.status && a.status !== filtros.status) return false;
    if (filtros.desde && a.criado_em < filtros.desde) return false;
    return true;
  });
}
/** Atualiza status do alerta (EM_ATENDIMENTO / RESOLVIDO / FALSO_POSITIVO). */
export function atualizarStatusAlerta(id, status, observacoes, atendidoPor) {
  const lista = lerLS(CH.alertas, []);
  const idx = lista.findIndex(a => a.id === id);
  if (idx === -1) return null;
  lista[idx].status = status;
  if (observacoes) lista[idx].observacoes = observacoes;
  lista[idx].atendido_em = Date.now();
  if (atendidoPor) lista[idx].atendido_por = atendidoPor;
  escreverLS(CH.alertas, lista);
  registrarAuditoria({
    acao: "ATUALIZAR_ALERTA",
    tabela_afetada: "alerta",
    registro_id: id,
    dados_depois: { status, observacoes }
  });
  return lista[idx];
}

// ---------- NOTIFICAÇÕES ----------
export function salvarNotificacao(n) {
  const lista = lerLS(CH.notificacoes, []);
  lista.unshift(n);
  if (lista.length > 200) lista.length = 200;
  escreverLS(CH.notificacoes, lista);
  return lista;
}
export function listarNotificacoes(filtros = {}) {
  const todos = lerLS(CH.notificacoes, []);
  return todos.filter(n => {
    if (filtros.canal && n.canal !== filtros.canal) return false;
    if (filtros.destinatario_id && n.destinatario_id !== filtros.destinatario_id) return false;
    if (filtros.nao_lidas && n.lido_em) return false;
    return true;
  });
}
/** Marca uma notificação como lida. */
export function marcarNotificacaoLida(id) {
  const lista = lerLS(CH.notificacoes, []);
  const n = lista.find(x => x.id === id);
  if (n) { n.lido_em = Date.now(); escreverLS(CH.notificacoes, lista); }
}
/** Marca todas as notificações de um destinatário como lidas. */
export function marcarTodasNotificacoesLidas(destinatarioId) {
  const lista = lerLS(CH.notificacoes, []);
  let mudou = false;
  lista.forEach(n => {
    if (n.destinatario_id === destinatarioId && !n.lido_em) {
      n.lido_em = Date.now();
      mudou = true;
    }
  });
  if (mudou) escreverLS(CH.notificacoes, lista);
}

// ---------- INTERVENÇÕES (mantido para compatibilidade) ----------
export function salvarIntervencao(pacienteId, texto, autorId = "u-e1") {
  const todas = lerLS(CH.intervencoes, {});
  if (!todas[pacienteId]) todas[pacienteId] = [];
  const reg = { id: gerarId(), texto: texto.trim(), autor_id: autorId, timestamp: Date.now() };
  todas[pacienteId].unshift(reg);
  escreverLS(CH.intervencoes, todas);
  registrarAuditoria({
    acao: "REGISTRAR_INTERVENCAO",
    tabela_afetada: "intervencao",
    registro_id: reg.id,
    dados_depois: { paciente_id: pacienteId, autor_id: autorId }
  });
  return todas[pacienteId];
}
export function listarIntervencoes(pacienteId) {
  const todas = lerLS(CH.intervencoes, {});
  return todas[pacienteId] || [];
}

// ---------- PLANOS DE CUIDADO ----------
function _planoOverride(p) {
  const o = lerLS(CH.planos, {});
  return o[p.id] ? { ...p, ...o[p.id] } : p;
}
export function listarPlanosCuidado(pacienteId) {
  const base = pacienteId ? _planos.filter(p => p.paciente_id === pacienteId) : _planos.slice();
  return base.map(_planoOverride);
}
/** Atualiza um plano de cuidado existente. */
export function atualizarPlanoCuidado(id, mudancas, autorId = null) {
  const overrides = lerLS(CH.planos, {});
  overrides[id] = { ...overrides[id], ...mudancas };
  escreverLS(CH.planos, overrides);
  registrarAuditoria({
    usuario_id: autorId,
    acao: "ATUALIZAR_PLANO_CUIDADO",
    tabela_afetada: "plano_cuidado",
    registro_id: id,
    dados_depois: mudancas
  });
}
/** Cria um novo plano para um paciente. */
export function criarPlanoCuidado({ paciente_id, enfermeiro_id, diagnostico_enfermagem, objetivos, intervencoes = [], parametros_alerta = {} }) {
  const novo = {
    id: gerarId(),
    paciente_id, enfermeiro_id,
    diagnostico_enfermagem, objetivos,
    intervencoes, parametros_alerta,
    data_inicio: new Date().toISOString().substring(0, 10),
    data_fim: null,
    status: "ATIVO"
  };
  _planos.push(novo);
  registrarAuditoria({
    usuario_id: enfermeiro_id,
    acao: "CRIAR_PLANO_CUIDADO",
    tabela_afetada: "plano_cuidado",
    registro_id: novo.id,
    dados_depois: { paciente_id, diagnostico_enfermagem }
  });
  return novo;
}

// ---------- MEDIÇÕES MANUAIS (auto-aferição persistente) ----------
/** Salva medição manual no localStorage para reaplicar ao recarregar a página. */
export function salvarMedicaoManual(pacienteId, { tipo, valor }) {
  const mapa = lerLS(CH.medicoes_man, {});
  if (!mapa[pacienteId]) mapa[pacienteId] = [];
  mapa[pacienteId].unshift({ tipo, valor, timestamp: Date.now() });
  if (mapa[pacienteId].length > 50) mapa[pacienteId].length = 50;
  escreverLS(CH.medicoes_man, mapa);
}
/** Recupera a última medição manual de cada tipo para reaplicar na simulação. */
export function ultimasMedicoesManuais(pacienteId) {
  const mapa = lerLS(CH.medicoes_man, {});
  const lista = mapa[pacienteId] || [];
  const ult = {};
  // como está em ordem decrescente, a primeira ocorrência de cada tipo é a mais recente
  lista.forEach(m => { if (!(m.tipo in ult)) ult[m.tipo] = m.valor; });
  return ult;
}

// ---------- TELECONSULTAS ----------
const CH_TELE = "monitorcare_teles_estado";  // overrides em localStorage
function _teleOverride(t) {
  const o = lerLS(CH_TELE, {});
  return o[t.id] ? { ...t, ...o[t.id] } : t;
}
export function listarTeleconsultas(pacienteId) {
  const base = pacienteId ? _teleconsultas.filter(t => t.paciente_id === pacienteId) : _teleconsultas.slice();
  return base.map(_teleOverride);
}

/** Agenda uma nova teleconsulta (persiste em memória até o reload). */
export function agendarTeleconsulta({ paciente_id, profissional_id, data_hora, duracao_min = 30, anotacoes = "" }) {
  const nova = {
    id: gerarId(),
    paciente_id, profissional_id, data_hora,
    duracao_min,
    sala_virtual: `https://meet.monitorcare.io/sala-${Math.floor(Math.random()*9000)+1000}`,
    status: "AGENDADA",
    anotacoes,
    criado_em: Date.now()
  };
  _teleconsultas.push(nova);
  registrarAuditoria({
    acao: "AGENDAR_TELECONSULTA",
    tabela_afetada: "teleconsulta",
    registro_id: nova.id,
    dados_depois: { paciente_id, profissional_id, data_hora }
  });
  return nova;
}

/** Atualiza uma teleconsulta (status, anotacoes, prescricao). */
export function atualizarTeleconsulta(id, mudancas) {
  const overrides = lerLS(CH_TELE, {});
  overrides[id] = { ...overrides[id], ...mudancas };
  escreverLS(CH_TELE, overrides);
  registrarAuditoria({
    acao: "ATUALIZAR_TELECONSULTA",
    tabela_afetada: "teleconsulta",
    registro_id: id,
    dados_depois: mudancas
  });
}

// ---------- AUDITORIA (LGPD) ----------
export function registrarAuditoria({ usuario_id = "u-e1", acao, tabela_afetada, registro_id = null, dados_antes = null, dados_depois = null }) {
  const lista = lerLS(CH.auditoria, []);
  lista.unshift({
    id: gerarId(),
    usuario_id, acao, tabela_afetada, registro_id,
    dados_antes, dados_depois,
    ip_origem: "127.0.0.1",            // simulado
    user_agent: navigator.userAgent,
    timestamp: Date.now()
  });
  if (lista.length > 500) lista.length = 500;
  escreverLS(CH.auditoria, lista);
}
export function listarAuditoria(filtros = {}) {
  const todos = lerLS(CH.auditoria, []);
  return todos.filter(a => {
    if (filtros.usuario_id && a.usuario_id !== filtros.usuario_id) return false;
    if (filtros.acao && a.acao !== filtros.acao) return false;
    if (filtros.desde && a.timestamp < filtros.desde) return false;
    return true;
  });
}

// ---------- RESET GERAL ----------
export function limparTudo() {
  Object.values(CH).forEach(k => localStorage.removeItem(k));
}

// ============================================================================
//  Compatibilidade com módulos antigos
// ============================================================================
// Mantém o array `PACIENTES` e `METADADOS_SINAIS` que outros módulos importam.
export const PACIENTES = _pacientes.map(p => {
  const u = obterUsuario(p.usuario_id);
  // Mantém os campos relacionais para que alerts.js consiga rotear
  // notificações para enfermeiro/médico responsáveis.
  return {
    id: p.id,
    usuario_id: p.usuario_id,
    enfermeiro_responsavel_id: p.enfermeiro_responsavel_id,
    medico_responsavel_id: p.medico_responsavel_id,
    perfil_clinico: p.perfil_clinico,
    cartao_sus: p.cartao_sus,
    comorbidades: p.comorbidades,
    medicamentos_uso: p.medicamentos_uso,
    nome: u.nome,
    idade: calcularIdade(u.data_nascimento),
    perfil: p.perfil_clinico.toLowerCase().replace("_", "-"),
    condicao: p.comorbidades.join(" + "),
    medicacoes: p.medicamentos_uso.map(m => m.nome),
    foto: p.foto,
    faixas: p.faixas
  };
});

export const METADADOS_SINAIS = {
  fc: {
    chave: "fc",
    nome: "Frequência Cardíaca",
    unidade: "bpm",
    cor: "#EF4444",
    descricao: "Mede os batimentos do coração por minuto. Importante para detectar arritmias e descompensação cardíaca.",
    faixaPadrao: "60-100 bpm"
  },
  spo2: {
    chave: "spo2",
    nome: "Saturação O₂",
    unidade: "%",
    cor: "#0EA5E9",
    descricao: "Percentual de oxigênio no sangue. Essencial em pacientes com problemas respiratórios como DPOC e pós-COVID.",
    faixaPadrao: "95-100%"
  },
  pressao: {
    chave: "pressao",
    nome: "Pressão Arterial",
    unidade: "mmHg",
    cor: "#F97316",
    descricao: "Força que o sangue exerce nas paredes das artérias. Indicador-chave para hipertensos e cardíacos.",
    faixaPadrao: "120/80 mmHg"
  },
  glicemia: {
    chave: "glicemia",
    nome: "Glicemia",
    unidade: "mg/dL",
    cor: "#14B8A6",
    descricao: "Nível de glicose no sangue. Fundamental para pacientes diabéticos no controle do tratamento.",
    faixaPadrao: "70-140 mg/dL"
  }
};
