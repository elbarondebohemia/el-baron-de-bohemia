// Worker de Cloudflare para "El Barón de Bohemia".
// Sirve la página (archivos estáticos) y se encarga del inicio de sesión con GitHub
// del modo edición en /auth y /callback (mismo protocolo que Decap CMS / Netlify).
// Necesita en Cloudflare (Settings → Variables and Secrets): GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/auth') return auth(url, env);
    if (url.pathname === '/callback') return callback(request, url, env);
    return env.ASSETS.fetch(request);
  },
};

function auth(url, env) {
  if (!env.GITHUB_CLIENT_ID) return new Response('Falta configurar GITHUB_CLIENT_ID en Cloudflare.', { status: 500 });
  const estado = crypto.randomUUID();
  const destino = new URL('https://github.com/login/oauth/authorize');
  destino.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  destino.searchParams.set('redirect_uri', `${url.origin}/callback`);
  destino.searchParams.set('scope', url.searchParams.get('scope') || 'repo');
  destino.searchParams.set('state', estado);
  return new Response(null, {
    status: 302,
    headers: {
      Location: destino.toString(),
      'Set-Cookie': `bb_estado=${estado}; Path=/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}

async function callback(request, url, env) {
  const codigo = url.searchParams.get('code');
  const estado = url.searchParams.get('state');
  const cookie = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)bb_estado=([^;]+)/)?.[1];

  let resultado, datos;
  if (!codigo || !estado || estado !== cookie) {
    resultado = 'error'; datos = { message: 'La solicitud de inicio de sesión no es válida. Intenta de nuevo.' };
  } else {
    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'el-baron-de-bohemia' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code: codigo, redirect_uri: `${url.origin}/callback` }),
    });
    const j = await r.json().catch(() => ({}));
    if (j.access_token) { resultado = 'success'; datos = { token: j.access_token, provider: 'github' }; }
    else { resultado = 'error'; datos = { message: j.error_description || 'GitHub no entregó el permiso.' }; }
  }

  const mensaje = `authorization:github:${resultado}:${JSON.stringify(datos)}`;
  const origen = url.origin;
  const html = `<!doctype html><meta charset="utf-8"><title>Iniciando sesión…</title>
<body style="font-family:sans-serif;background:#0b0907;color:#e8d3a1;text-align:center;padding-top:60px">
<p>${resultado === 'success' ? 'Sesión iniciada. Esta ventana se cerrará sola.' : 'No se pudo iniciar sesión: ' + String(datos.message).replace(/[<>&]/g, '')}</p>
<script>
(function(){
  var mensaje = ${JSON.stringify(mensaje).replace(/</g, '\\u003c')}, origen = ${JSON.stringify(origen)};
  if(!window.opener) return;
  window.addEventListener('message', function(e){
    if(e.origin !== origen) return;
    window.opener.postMessage(mensaje, origen);
  });
  window.opener.postMessage('authorizing:github', origen);
})();
</script></body>`;
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': 'bb_estado=; Path=/callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
    },
  });
}
