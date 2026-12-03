'use strict';
// Proveedores de IA para los bichos. El motor sigue siendo Claude Code; con otro proveedor solo cambia
// a dónde manda las peticiones (variables ANTHROPIC_* / Vertex / Bedrock que lee el lanzador `bichos`).
// Los alias de modelo de los agentes (opus / sonnet / haiku) se mapean a "principal / medio / rápido".
const MODELOS = [
  { k: 'principal', label: 'Modelo principal (Capi, Bit, Nube)', requerido: true },
  { k: 'medio', label: 'Modelo medio (Luma, Champi, Bolo)', ayuda: 'Vacío = el principal' },
  { k: 'rapido', label: 'Modelo rápido (Zapi, Glup, títulos)', ayuda: 'Vacío = el medio' },
];
const llave = (label, ayuda) => ({ k: 'llave', label, secreto: true, requerido: true, ayuda });
const base = (valor) => ({ k: 'base', label: 'Dirección del servicio', valor, requerido: true });
const conModelos = (ej) => MODELOS.map((m, i) => (i === 0 ? { ...m, ayuda: 'Ej. ' + ej } : m));

const PROVEEDORES = [
  {
    id: 'claude',
    nombre: 'Claude (tu cuenta)',
    tipo: 'login',
    icono: 'assets/proveedores/claude.svg',
    desc: 'Tu sesión de Claude Code (plan Pro/Max). Es lo que usan hoy. No necesita llaves.',
    campos: [],
  },
  {
    id: 'anthropic',
    nombre: 'API de Anthropic',
    tipo: 'anthropic',
    icono: 'assets/proveedores/anthropic.svg',
    desc: 'Claude pagando por uso con una API key de console.anthropic.com.',
    campos: [llave('API key', 'sk-ant-…')],
  },
  {
    id: 'openrouter',
    nombre: 'OpenRouter',
    tipo: 'compat',
    icono: 'assets/proveedores/openrouter.svg',
    desc: 'Una sola llave para cientos de modelos: GPT, Gemini, Llama, Qwen, Claude…',
    campos: [base('https://openrouter.ai/api'), llave('API key', 'sk-or-…'), ...conModelos('openai/gpt-5 o google/gemini-2.5-pro')],
  },
  {
    id: 'deepseek',
    nombre: 'DeepSeek',
    tipo: 'compat',
    icono: 'assets/proveedores/deepseek.svg',
    desc: 'Modelos DeepSeek con su endpoint compatible con Anthropic.',
    campos: [base('https://api.deepseek.com/anthropic'), llave('API key'), ...conModelos('deepseek-chat')],
  },
  {
    id: 'kimi',
    nombre: 'Kimi (Moonshot)',
    tipo: 'compat',
    icono: 'assets/proveedores/moonshotai.svg',
    desc: 'Modelos Kimi de Moonshot AI.',
    campos: [base('https://api.moonshot.ai/anthropic'), llave('API key'), ...conModelos('kimi-k2')],
  },
  {
    id: 'zai',
    nombre: 'Z.ai (GLM)',
    tipo: 'compat',
    icono: 'assets/proveedores/zai.svg',
    desc: 'Modelos GLM de Z.ai.',
    campos: [base('https://api.z.ai/api/anthropic'), llave('API key'), ...conModelos('glm-5.2')],
  },
  {
    id: 'ollama',
    nombre: 'Ollama (local)',
    tipo: 'compat',
    icono: 'assets/proveedores/ollama.svg',
    desc: 'Modelos abiertos en tu propia PC, sin internet ni costo. Requiere Ollama 0.14 o superior.',
    nota: 'Si Ollama corre en Windows y no responde desde WSL, cambia localhost por la IP de Windows.',
    campos: [base('http://localhost:11434'), ...conModelos('qwen3-coder')],
  },
  {
    id: 'vertex',
    nombre: 'Google Vertex AI',
    tipo: 'vertex',
    icono: 'assets/proveedores/googlecloud.svg',
    desc: 'Claude a través de tu proyecto de Google Cloud. Usa tu sesión de gcloud en WSL.',
    nota: 'Antes, una vez en WSL: gcloud auth application-default login',
    campos: [
      { k: 'proyecto', label: 'ID del proyecto de GCP', requerido: true },
      { k: 'region', label: 'Región', valor: 'global', requerido: true },
    ],
  },
  {
    id: 'bedrock',
    nombre: 'Amazon Bedrock',
    tipo: 'bedrock',
    icono: 'assets/proveedores/amazonwebservices.svg',
    desc: 'Claude a través de tu cuenta de AWS.',
    campos: [{ k: 'region', label: 'Región de AWS', valor: 'us-east-1', requerido: true }, llave('API key de Bedrock')],
  },
  {
    id: 'gateway',
    nombre: 'Gateway propio',
    tipo: 'compat',
    icono: 'assets/proveedores/gateway.svg',
    desc: 'Cualquier servicio compatible con la API de Anthropic (LiteLLM, un proxy de tu empresa…).',
    campos: [
      { k: 'base', label: 'Dirección del servicio', requerido: true, ayuda: 'https://mi-gateway.ejemplo.com' },
      { ...llave('Token'), requerido: false, ayuda: 'Opcional' },
      ...conModelos('el nombre que exponga tu gateway'),
    ],
  },
];

// Variables de entorno que recibe `claude` para cada proveedor (solo las lee el lanzador, nunca el renderer).
function entorno(p, v) {
  const m1 = v.principal,
    m2 = v.medio || m1,
    m3 = v.rapido || m2;
  const modelos = m1
    ? { ANTHROPIC_MODEL: m1, ANTHROPIC_DEFAULT_OPUS_MODEL: m1, ANTHROPIC_DEFAULT_SONNET_MODEL: m2, ANTHROPIC_DEFAULT_HAIKU_MODEL: m3 }
    : {};
  if (p.tipo === 'anthropic') return { ANTHROPIC_API_KEY: v.llave };
  if (p.tipo === 'compat')
    return { ANTHROPIC_BASE_URL: v.base, ANTHROPIC_AUTH_TOKEN: v.llave || 'bichos', ANTHROPIC_API_KEY: '', ...modelos };
  if (p.tipo === 'vertex')
    return { CLAUDE_CODE_USE_VERTEX: '1', ANTHROPIC_VERTEX_PROJECT_ID: v.proyecto, CLOUD_ML_REGION: v.region };
  if (p.tipo === 'bedrock') return { CLAUDE_CODE_USE_BEDROCK: '1', AWS_REGION: v.region, AWS_BEARER_TOKEN_BEDROCK: v.llave };
  return {};
}

const publico = () =>
  PROVEEDORES.map(({ id, nombre, icono, desc, nota, campos }) => ({
    id,
    nombre,
    icono,
    desc,
    nota,
    campos: campos.map(({ k, label, ayuda, requerido, secreto, valor }) => ({ k, label, ayuda, requerido, secreto, valor })),
  }));

module.exports = { PROVEEDORES, entorno, publico };
