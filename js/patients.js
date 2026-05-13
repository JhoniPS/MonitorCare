/**
 * patients.js — Compatibilidade.
 *
 * O “banco de dados” do MonitorCare agora vive em js/mockdb.js, que modela
 * as 9 entidades da arquitetura (usuários, pacientes, dispositivos,
 * medições, alertas, notificações, planos de cuidado, teleconsultas e
 * auditoria LGPD). Este módulo apenas re-exporta PACIENTES e os metadados
 * dos sinais vitais para os módulos antigos.
 */

export {
  PACIENTES,
  METADADOS_SINAIS,
  obterPaciente
} from "./mockdb.js";
