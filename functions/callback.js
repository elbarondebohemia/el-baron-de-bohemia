// GitHub vuelve aquí después de autorizar. Cambia el código por un token y se lo entrega
// a la ventana del editor (mismo protocolo que usa Decap CMS / Netlify).
// Necesita en Cloudflare: GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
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
<p>${resultado === 'success' ? 'Sesión iniciada. Esta ventana se cerrará sola.' : 'No se pudo iniciar sesión.'}</p>
<script>
(function(){
  var mensaje = ${JSON.stringify(mensaje)}, origen = ${JSON.stringify(origen)};
  if(!window.opener){ return; }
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
