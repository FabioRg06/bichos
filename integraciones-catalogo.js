'use strict';
// Catálogo de servidores MCP conocidos. Cada campo dice dónde va su valor:
// header (HTTP), env (variable de entorno del proceso stdio) o arg (argumento extra al final).
const bearer = (label, ayuda) => ({
  k: 'token',
  label,
  ayuda,
  donde: 'header',
  nombre: 'Authorization',
  prefijo: 'Bearer ',
  secreto: true,
  requerido: true,
});
const env = (k, label, extra) => ({ k, label, donde: 'env', secreto: true, requerido: true, ...extra });
const arg = (k, label, valor, extra) => ({ k, label, donde: 'arg', valor, requerido: true, ...extra });
const npx = (pkg) => ({ tipo: 'stdio', command: 'npx', args: ['-y', pkg] });
const uvx = (...a) => ({ tipo: 'stdio', command: 'uvx', args: a });
const OAUTH = 'Usa OAuth: autentícala una vez con `claude` interactivo (/mcp) usando este mismo nombre.';

const CATALOGO = [
  {
    id: 'github',
    nombre: 'GitHub',
    icono: 'github.svg',
    desc: 'Repos, issues, pull requests y Actions.',
    tipo: 'http',
    url: 'https://api.githubcopilot.com/mcp/',
    campos: [bearer('Token personal (PAT)', 'github.com/settings/tokens')],
  },
  { id: 'notion', nombre: 'Notion', icono: 'notion.svg', desc: 'Páginas y bases de datos de Notion.', tipo: 'http', url: 'https://mcp.notion.com/mcp', nota: OAUTH },
  { id: 'linear', nombre: 'Linear', icono: 'linear.svg', desc: 'Issues, proyectos y ciclos de Linear.', tipo: 'http', url: 'https://mcp.linear.app/mcp', nota: OAUTH },
  { id: 'atlassian', nombre: 'Jira y Confluence', icono: 'atlassian.svg', desc: 'Atlassian: tickets de Jira y páginas de Confluence.', tipo: 'sse', url: 'https://mcp.atlassian.com/v1/sse', nota: OAUTH },
  { id: 'sentry', nombre: 'Sentry', icono: 'sentry.svg', desc: 'Errores, eventos y releases de Sentry.', tipo: 'http', url: 'https://mcp.sentry.dev/mcp', nota: OAUTH },
  { id: 'cloudflare-docs', nombre: 'Cloudflare Docs', icono: 'cloudflare-docs.svg', desc: 'Busca en la documentación de Cloudflare.', tipo: 'http', url: 'https://docs.mcp.cloudflare.com/mcp' },
  {
    id: 'context7',
    nombre: 'Context7',
    icono: 'context7.png',
    desc: 'Documentación actualizada de librerías y frameworks.',
    tipo: 'http',
    url: 'https://mcp.context7.com/mcp',
    campos: [{ k: 'key', label: 'API key (opcional)', donde: 'header', nombre: 'CONTEXT7_API_KEY', secreto: true }],
  },
  {
    id: 'filesystem',
    nombre: 'Sistema de archivos',
    icono: 'filesystem.svg',
    desc: 'Leer y escribir archivos dentro de una carpeta permitida.',
    ...npx('@modelcontextprotocol/server-filesystem'),
    campos: [arg('ruta', 'Carpeta permitida (ruta WSL)', '/home/fabio/bichos-workspace')],
  },
  { id: 'fetch', nombre: 'Fetch', icono: 'fetch.svg', desc: 'Descarga páginas web y las convierte a Markdown.', ...uvx('mcp-server-fetch') },
  { id: 'memory', nombre: 'Memoria', icono: 'memory.svg', desc: 'Grafo de conocimiento persistente.', ...npx('@modelcontextprotocol/server-memory') },
  { id: 'sequential-thinking', nombre: 'Pensamiento secuencial', icono: 'sequential-thinking.svg', desc: 'Razonamiento paso a paso estructurado.', ...npx('@modelcontextprotocol/server-sequential-thinking') },
  { id: 'playwright', nombre: 'Playwright', icono: 'playwright.svg', desc: 'Navegador automatizado: abrir, clicar, rellenar.', ...npx('@playwright/mcp@latest') },
  { id: 'time', nombre: 'Hora', icono: 'time.svg', desc: 'Hora actual y conversión de zonas horarias.', ...uvx('mcp-server-time') },
  {
    id: 'git',
    nombre: 'Git',
    icono: 'git.svg',
    desc: 'Log, diff, commits y ramas de un repositorio local.',
    ...uvx('mcp-server-git'),
    campos: [arg('repo', 'Repositorio (ruta WSL)', '', { flag: '--repository' })],
  },
  {
    id: 'postgres',
    nombre: 'PostgreSQL',
    icono: 'postgres.svg',
    desc: 'Consultas de solo lectura a PostgreSQL.',
    ...npx('@modelcontextprotocol/server-postgres'),
    campos: [arg('url', 'Cadena de conexión', '', { secreto: true, ayuda: 'postgresql://usuario:clave@host/db' })],
  },
  {
    id: 'sqlite',
    nombre: 'SQLite',
    icono: 'sqlite.svg',
    desc: 'Consultas y análisis sobre un archivo SQLite.',
    ...uvx('mcp-server-sqlite'),
    campos: [arg('db', 'Archivo .db (ruta WSL)', '', { flag: '--db-path' })],
  },
  {
    id: 'brave-search',
    nombre: 'Brave Search',
    icono: 'brave-search.svg',
    desc: 'Búsqueda web y local con la API de Brave.',
    ...npx('@modelcontextprotocol/server-brave-search'),
    campos: [env('BRAVE_API_KEY', 'API key de Brave')],
  },
  {
    id: 'slack',
    nombre: 'Slack',
    icono: 'slack.svg',
    desc: 'Leer y publicar mensajes en canales de Slack.',
    ...npx('@modelcontextprotocol/server-slack'),
    campos: [env('SLACK_BOT_TOKEN', 'Bot token (xoxb-…)'), env('SLACK_TEAM_ID', 'Team ID (T…)', { secreto: false })],
  },
  {
    id: 'gdrive',
    nombre: 'Google Drive',
    icono: 'gdrive.svg',
    desc: 'Buscar y leer archivos de Google Drive.',
    ...npx('@modelcontextprotocol/server-gdrive'),
    nota: 'Antes ejecuta en WSL `npx -y @modelcontextprotocol/server-gdrive auth` con tus credenciales OAuth de Google.',
    campos: [
      env('GDRIVE_OAUTH_PATH', 'Ruta a gcp-oauth.keys.json', { secreto: false }),
      env('GDRIVE_CREDENTIALS_PATH', 'Ruta a .gdrive-server-credentials.json', { secreto: false }),
    ],
  },
  { id: 'vercel', nombre: 'Vercel', icono: 'vercel.svg', desc: 'Proyectos, despliegues, logs y analíticas de Vercel.', tipo: 'http', url: 'https://mcp.vercel.com', nota: OAUTH },
  { id: 'supabase', nombre: 'Supabase', icono: 'supabase.svg', desc: 'Proyectos, bases de datos y funciones de Supabase.', tipo: 'http', url: 'https://mcp.supabase.com/mcp', nota: OAUTH },
  { id: 'figma', nombre: 'Figma', icono: 'figma.svg', desc: 'Diseños de Figma como contexto para generar código.', tipo: 'http', url: 'https://mcp.figma.com/mcp', nota: OAUTH },
  { id: 'asana', nombre: 'Asana', icono: 'asana.svg', desc: 'Tareas y proyectos de Asana.', tipo: 'http', url: 'https://mcp.asana.com/v2/mcp', nota: OAUTH },
  { id: 'canva', nombre: 'Canva', icono: 'canva.svg', desc: 'Crear y consultar diseños de Canva.', tipo: 'http', url: 'https://mcp.canva.com/mcp', nota: OAUTH },
  { id: 'intercom', nombre: 'Intercom', icono: 'intercom.svg', desc: 'Conversaciones y contactos de Intercom (workspace US).', tipo: 'http', url: 'https://mcp.intercom.com/mcp', nota: OAUTH },
  { id: 'monday', nombre: 'monday.com', icono: 'monday.png', desc: 'Tableros, ítems y espacios de monday.com.', tipo: 'http', url: 'https://mcp.monday.com/mcp', nota: OAUTH },
  { id: 'netlify', nombre: 'Netlify', icono: 'netlify.svg', desc: 'Sitios, despliegues y variables de Netlify.', tipo: 'http', url: 'https://mcp.netlify.com/mcp', nota: OAUTH },
  {
    id: 'huggingface',
    nombre: 'Hugging Face',
    icono: 'huggingface.svg',
    desc: 'Modelos, datasets, Spaces y papers del Hub.',
    tipo: 'http',
    url: 'https://huggingface.co/mcp',
    campos: [{ ...bearer('Token de acceso (opcional)', 'huggingface.co/settings/tokens'), requerido: false }],
  },
  { id: 'gitlab', nombre: 'GitLab', icono: 'gitlab.svg', desc: 'Issues, merge requests y pipelines en gitlab.com.', tipo: 'http', url: 'https://gitlab.com/api/v4/mcp', nota: OAUTH },
  { id: 'cloudflare', nombre: 'Cloudflare', icono: 'cloudflare.svg', desc: 'API completa de Cloudflare (Workers, DNS, R2…).', tipo: 'http', url: 'https://mcp.cloudflare.com/mcp', nota: OAUTH },
  { id: 'microsoft-learn', nombre: 'Microsoft Learn', icono: 'microsoft-learn.svg', desc: 'Busca en la documentación oficial de Microsoft.', tipo: 'http', url: 'https://learn.microsoft.com/api/mcp' },
  {
    id: 'mongodb',
    nombre: 'MongoDB',
    icono: 'mongodb.svg',
    desc: 'Consultar y administrar bases de datos MongoDB.',
    ...npx('mongodb-mcp-server@latest'),
    campos: [env('MDB_MCP_CONNECTION_STRING', 'Cadena de conexión', { ayuda: 'mongodb+srv://usuario:clave@cluster/db' })],
  },
  {
    id: 'redis',
    nombre: 'Redis',
    icono: 'redis.svg',
    desc: 'Consultar y modificar datos en Redis.',
    ...uvx('--from', 'redis-mcp-server@latest', 'redis-mcp-server'),
    campos: [arg('url', 'URL de conexión', '', { flag: '--url', secreto: true, ayuda: 'redis://usuario:clave@host:6379/0' })],
  },
];

// Vista pública del catálogo para el renderer (sin funciones ni datos internos de más).
const publico = () =>
  CATALOGO.map((c) => ({
    id: c.id,
    nombre: c.nombre,
    icono: 'assets/integraciones/' + c.icono,
    desc: c.desc,
    tipo: c.tipo,
    destino: c.url || [c.command, ...c.args].join(' '),
    nota: c.nota || '',
    campos: (c.campos || []).map(({ k, label, ayuda, secreto, requerido, valor }) => ({
      k,
      label,
      ayuda: ayuda || '',
      secreto: !!secreto,
      requerido: !!requerido,
      valor: valor || '',
    })),
  }));

module.exports = { CATALOGO, publico };
