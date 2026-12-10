// Inicio de sesión con GitHub para el modo edición (Cloudflare Pages Functions).
// Abre la página de autorización de GitHub. Necesita en Cloudflare la variable GITHUB_CLIENT_ID.
export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) return new Response('Falta configurar GITHUB_CLIENT_ID en Cloudflare.', { status: 500 });
  const url = new URL(request.url);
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
