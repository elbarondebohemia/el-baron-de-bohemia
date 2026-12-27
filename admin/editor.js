/* =====================================================================
   MODO EDICIÓN VISUAL de El Barón de Bohemia
   Se abre desde /admin (o agregando ?editar a la dirección).
   La página se ve tal cual y cada texto, foto, canción o video se
   cambia directamente sobre ella. "Guardar" sube los cambios a GitHub
   y Netlify publica la página nueva en uno o dos minutos.
   ===================================================================== */
(() => {
const BB = window.BB; if(!BB) return;
const { S, M, R } = BB;
const REPO = 'elbarondebohemia/el-baron-de-bohemia', RAMA = 'main';
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const GENEROS = ['Boleros', 'Valses y pasillos', 'Música colombiana', 'Baladas', 'Tangos', 'Rancheras'];

const cambiados = new Set();        // 'sitio' | 'multimedia' | 'repertorio'
const pendientes = new Map();       // ruta del archivo nuevo -> File
const vista = new Map();            // ruta del archivo nuevo -> URL local para verlo antes de guardar
document.body.classList.add('editando');

/* ---------------- estilos del modo edición ---------------- */
const estilo = document.createElement('style');
estilo.textContent = `
  .editando [contenteditable]{outline:1px dashed rgba(212,169,79,.45);outline-offset:4px;border-radius:2px;cursor:text;min-width:1em}
  .editando [contenteditable]:hover{outline-color:var(--oro)}
  .editando [contenteditable]:focus{outline:2px solid var(--oro);background:rgba(212,169,79,.07)}
  .editando [contenteditable]:empty::before{content:"(escribe aquí)";opacity:.4;font-style:italic}
  .editando .desplegable .texto[contenteditable]:empty::before{content:attr(data-vacio)}
  .editando .desplegable .texto{min-height:3em;margin:0 16px 14px;padding:6px 8px}
  .ed-barra{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:1000;display:flex;flex-wrap:wrap;gap:8px;
    align-items:center;justify-content:center;background:rgba(14,11,8,.97);border:1px solid var(--oro-osc);border-radius:22px;
    padding:8px 10px 8px 16px;box-shadow:0 12px 34px rgba(0,0,0,.65);color:var(--crema);font-family:var(--serif);
    max-width:calc(100vw - 16px);width:max-content}
  .ed-barra .ed-titulo{font-family:var(--serif-cap);letter-spacing:1.5px;font-size:13px;color:var(--oro-claro)}
  .ed-barra .ed-estado{font-style:italic;font-size:15px;color:var(--tenue);min-width:150px}
  .ed-btn{font:600 15px var(--serif);border-radius:999px;padding:7px 15px;border:1px solid var(--oro-osc);background:rgba(0,0,0,.35);
    color:var(--oro-claro);cursor:pointer;min-height:38px;line-height:1.1;white-space:nowrap}
  .ed-btn:hover{border-color:var(--oro);color:#f3d48a}
  .ed-btn.prim{background:var(--oro);color:#1c1106;border-color:var(--oro)}
  .ed-btn.peligro{color:#e7a08a;border-color:rgba(231,160,138,.45)}
  .ed-btn:disabled{opacity:.45;cursor:default}
  .ed-btn.chico{font-size:13px;padding:5px 11px;min-height:32px}
  .ed-sobre{position:absolute;z-index:6;display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
  .ed-sobre.abajo{left:50%;bottom:14px;transform:translateX(-50%)}
  .ed-acciones{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 14px}
  .ed-acciones select{font:15px var(--serif);background:#1a140e;color:var(--oro-claro);border:1px solid var(--oro-osc);border-radius:999px;padding:5px 10px;min-height:32px}
  /* que las opciones de los menús se lean bien (fondo oscuro, letra clara) */
  body.editando select option{background:#1a140e;color:#f3e3b8;font-size:17px}
  /* ventana para agregar canciones */
  .ed-modal{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px}
  .ed-caja{background:#15100b;border:1px solid var(--oro-osc);border-radius:10px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:22px 22px 18px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
  .ed-caja h3{font:400 italic 28px var(--serif);color:var(--oro-claro);margin-bottom:14px}
  .ed-caja label{display:block;font:600 14px var(--serif-cap);letter-spacing:1.5px;color:var(--oro);margin:14px 0 6px}
  .ed-caja select,.ed-caja input{width:100%;font:19px var(--serif);background:#0b0907;color:#f3e3b8;border:1px solid var(--oro-osc);border-radius:8px;padding:10px 12px;min-height:46px}
  .ed-caja select:focus,.ed-caja input:focus{outline:2px solid var(--oro);outline-offset:1px}
  .ed-caja .ed-fila{margin-bottom:8px}
  .ed-caja .ed-fila small{display:block;color:var(--tenue);font-size:13px;margin-top:3px;word-break:break-all}
  .ed-caja .ed-pie{display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}
  .ed-nueva{border:2px dashed var(--oro-osc)!important;display:grid;place-items:center;min-height:220px;cursor:pointer;
    color:var(--oro-claro);font:italic 22px var(--serif);text-align:center;padding:20px;background:rgba(212,169,79,.04)!important}
  .ed-nueva:hover{border-color:var(--oro)!important;background:rgba(212,169,79,.09)!important}
  .ed-agregar{margin-top:10px}
  .ed-pendiente{outline:2px solid #6fbf73;outline-offset:3px}
  .ed-aviso{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:1001;background:#1c1610;border:1px solid var(--oro);
    color:var(--crema);padding:12px 20px;border-radius:14px;font:17px var(--serif);box-shadow:0 10px 30px rgba(0,0,0,.6);max-width:92vw;text-align:center}
  .ed-ayuda{font:italic 15px var(--serif);color:var(--tenue);margin-top:8px}
  .editando .rep-grupo .ed-x{margin-left:auto;background:none;border:0;color:var(--tenue);cursor:pointer;font-size:15px;padding:0 6px}
  .editando .rep-grupo .ed-x:hover{color:#e7a08a}
  .editando .canciones li{display:flex;align-items:baseline;gap:8px}
  @media(max-width:860px){.ed-barra{bottom:8px;padding:6px 8px;gap:6px;border-radius:16px}
    .ed-barra .ed-titulo,.ed-barra .ed-ver{display:none}.ed-barra .ed-estado{min-width:0;font-size:13px;flex-basis:100%;text-align:center}
    .ed-barra .ed-btn{font-size:14px;padding:6px 14px;min-height:36px}}
`;
document.head.appendChild(estilo);

/* ---------------- utilidades ---------------- */
const poner = (obj, ruta, v) => { const k = ruta.split('.'); let o = obj; k.slice(0, -1).forEach(x => o = (o[x] ??= {})); o[k.at(-1)] = v; };
/* lee el texto conservando los saltos de línea (Shift+Enter) */
const crudo = n => n.nodeType === 3 ? n.data : n.nodeName === 'BR' ? '\n'
  : [...n.childNodes].map(crudo).join('') + (/^(DIV|P)$/.test(n.nodeName) && n.parentNode?.isContentEditable ? '\n' : '');
const texto = el => crudo(el).replace(/\r/g, '').replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
function marcar(archivo){ cambiados.add(archivo); barra(); }
function aviso(msg, ms = 4500){
  $('.ed-aviso')?.remove();
  const d = Object.assign(document.createElement('div'), { className: 'ed-aviso', textContent: msg });
  document.body.appendChild(d); if(ms) setTimeout(() => d.remove(), ms); return d;
}
function boton(txt, fn, clase = ''){
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'ed-btn ' + clase, textContent: txt });
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(e); });
  return b;
}
/* convierte un elemento en editable; alCambiar recibe el texto nuevo */
function editable(el, alCambiar, { enter } = {}){
  if(el.dataset.ed) return; el.dataset.ed = '1';
  try { el.contentEditable = 'plaintext-only'; } catch { }
  if(el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
  el.spellcheck = true;
  el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  el.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  el.addEventListener('keydown', e => {
    if(e.key !== 'Enter') return;
    e.preventDefault();
    if(e.shiftKey){
      /* Shift+Enter: salto de línea dentro del mismo texto */
      document.execCommand('insertLineBreak');
      alCambiar(texto(el));
      return;
    }
    enter ? enter(e) : el.blur();
  });
  el.addEventListener('input', () => alCambiar(texto(el)));
}
function elegirArchivo(accept, multiple = false){
  return new Promise(ok => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept, multiple });
    i.onchange = () => ok([...i.files]); i.click();
  });
}
const limpiarNombre = n => n.replace(/\.[^.]+$/, '').replace(/\s*-?\s*el bar[oó]n de bohemia.*$/i, '').replace(/[_]+/g, ' ').trim();
function nuevaRuta(carpeta, nombre, ext){
  return `media/uploads/${carpeta}/${BB.slug(nombre) || 'archivo'}-${Date.now().toString(36)}.${ext}`;
}
/* reduce fotos grandes antes de subirlas */
async function prepararImagen(file, max){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  if(k === 1 && file.size < 1.2e6) return file;
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const png = file.type === 'image/png';
  const b = await new Promise(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', .86));
  return new File([b], file.name.replace(/\.\w+$/, png ? '.png' : '.jpg'), { type: b.type });
}
/* guarda un archivo para subirlo con el próximo "Guardar" y devuelve su ruta */
async function prepararSubida(file, carpeta, maxImg){
  if(file.type.startsWith('image/')) file = await prepararImagen(file, maxImg || 1600);
  if(file.size > 25e6){ aviso(`"${file.name}" pesa ${(file.size / 1e6).toFixed(0)} MB. El máximo es 25 MB; para videos usa un enlace de YouTube.`, 7000); return null; }
  const ext = (file.name.match(/\.(\w+)$/)?.[1] || 'bin').toLowerCase();
  const ruta = nuevaRuta(carpeta, limpiarNombre(file.name), ext);
  pendientes.set(ruta, file); vista.set(ruta, URL.createObjectURL(file));
  return ruta;
}
/* muestra los archivos aún no guardados usando su copia local */
function previsualizar(raiz = document){
  $$('img[src], audio[src]', raiz).forEach(e => { const r = e.getAttribute('src'); if(vista.has(r)) e.src = vista.get(r); });
  const f = S.descubre?.fondo; if(vista.has(f)) $('#descubre').style.setProperty('--fondo', `url("${vista.get(f)}")`);
}

/* ================= TEXTOS, LISTAS Y FOTOS (sitio.json) ================= */
function listaEditable(cont, selItem, alGuardar, crear){
  $$(selItem, cont).forEach(el => editable(el, () => alGuardar(), {
    enter: () => { const n = crear(); el.after(n); prepararItem(n); n.focus(); alGuardar(); }
  }));
  function prepararItem(n){
    editable(n, () => alGuardar(), { enter: () => { const m = crear(); n.after(m); prepararItem(m); m.focus(); alGuardar(); } });
    borrarVacio(n);
  }
  function borrarVacio(el){
    if(el.dataset.edBorrar) return; el.dataset.edBorrar = '1';
    el.addEventListener('keydown', e => {
      if(e.key === 'Backspace' && !texto(el)){ e.preventDefault(); const prev = el.previousElementSibling; el.remove(); prev?.focus(); alGuardar(); }
    });
  }
  $$(selItem, cont).forEach(borrarVacio);
  return prepararItem;
}

function decorarSitio(){
  $$('[data-k]').forEach(el => editable(el, v => { poner(S, el.dataset.k, v); marcar('sitio'); }));

  /* listas de servicios */
  $$('[data-lista]').forEach(ul => {
    const guardar = () => { poner(S, ul.dataset.lista, $$('li', ul).map(texto)); marcar('sitio'); };
    const preparar = listaEditable(ul, 'li', guardar, () => document.createElement('li'));
    if(!ul.dataset.edAdd){ ul.dataset.edAdd = 1;
      const b = boton('+ Agregar', () => { const li = document.createElement('li'); ul.appendChild(li); preparar(li); li.focus(); guardar(); }, 'chico ed-agregar');
      ul.after(b);
    }
  });

  /* párrafos de la historia */
  const cont = $('#baron-parrafos');
  const guardarP = () => { S.baron.parrafos = $$('p', cont).map(texto); marcar('sitio'); };
  const prepP = listaEditable(cont, 'p', guardarP, () => document.createElement('p'));
  if(!cont.dataset.edAdd){ cont.dataset.edAdd = 1;
    const b = boton('+ Agregar párrafo', () => { const p = document.createElement('p'); cont.appendChild(p); prepP(p); p.focus(); guardarP(); }, 'chico ed-agregar');
    cont.after(b);
    const ayuda = Object.assign(document.createElement('p'), { className: 'ed-ayuda', textContent: 'Enter crea un párrafo nuevo. Para borrar uno, déjalo vacío y presiona borrar.' });
    b.after(ayuda);
  }

  /* cifras (+200 interpretaciones…) */
  $$('#baron-datos .dato').forEach((d, i) => {
    editable($('strong', d), v => { S.baron.datos[i].numero = v; marcar('sitio'); });
    editable($('span', d), v => { S.baron.datos[i].texto = v; marcar('sitio'); });
  });

  /* fotos */
  $$('[data-foto]').forEach(el => {
    if($('.ed-sobre', el)) return;
    el.style.position = 'relative';
    const caja = Object.assign(document.createElement('div'), { className: 'ed-sobre abajo' });
    caja.appendChild(boton('📷 Cambiar foto', async () => {
      const [f] = await elegirArchivo('image/*'); if(!f) return;
      const ruta = await prepararSubida(f, 'fotos'); if(!ruta) return;
      poner(S, el.dataset.foto, ruta); marcar('sitio'); repintarSitio();
    }));
    el.appendChild(caja);
  });

  /* fondo de "Descubre más" */
  const desc = $('#descubre .wrap') || $('#descubre');
  if(!$('.ed-fondo', desc)){
    const b = boton('🖼 Cambiar fondo de esta sección', async () => {
      const [f] = await elegirArchivo('image/*'); if(!f) return;
      const ruta = await prepararSubida(f, 'fotos', 1800); if(!ruta) return;
      S.descubre.fondo = ruta; marcar('sitio'); repintarSitio();
    }, 'chico ed-fondo');
    b.style.margin = '18px auto 0'; b.style.display = 'block';
    desc.appendChild(b);
  }

  /* narración */
  const nar = $('#narracion');
  if(!$('.ed-narracion')){
    const caja = Object.assign(document.createElement('div'), { className: 'ed-narracion' });
    caja.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 20px';
    caja.appendChild(boton('🎙 Cambiar narración (mp3)', async () => {
      const [f] = await elegirArchivo('audio/*'); if(!f) return;
      const ruta = await prepararSubida(f, 'narracion'); if(!ruta) return;
      S.baron.narracion = ruta; marcar('sitio'); repintarSitio();
    }, 'chico'));
    caja.appendChild(boton('Quitar narración', () => {
      if(!confirm('¿Quitar el botón de narración de la página?')) return;
      S.baron.narracion = ''; marcar('sitio'); repintarSitio();
    }, 'chico peligro'));
    nar.after(caja);
  }
}
function repintarSitio(){ BB.pintarSitio(S); decorarSitio(); previsualizar(); }

/* ================= MULTIMEDIA (multimedia.json) ================= */
const seccionActiva = () => $('#media-tabs .tab[aria-selected="true"]')?.dataset.id || 'canciones';
const generosDe = lista => [...new Set([...GENEROS, ...lista.map(x => x.genero).filter(Boolean)])];
const nombreBonito = f => { const t = limpiarNombre(f.name).toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };

/* ventana para elegir el género y revisar el nombre de las canciones nuevas;
   devuelve { genero, canciones:[{archivo, titulo}] } o null si se cancela */
function ventanaCanciones(archivos, generos, sugerido){
  return new Promise(ok => {
    const m = Object.assign(document.createElement('div'), { className: 'ed-modal' });
    m.innerHTML = `<div class="ed-caja" role="dialog" aria-modal="true" aria-label="Agregar canciones">
      <h3>${archivos.length === 1 ? 'Agregar canción' : `Agregar ${archivos.length} canciones`}</h3>
      <label for="ed-genero-nuevo">Género</label>
      <select id="ed-genero-nuevo">
        <option value="" disabled ${sugerido ? '' : 'selected'}>Elige el género…</option>
        ${generos.map(g => `<option ${g === sugerido ? 'selected' : ''}>${BB.esc(g)}</option>`).join('')}
        <option value="__otro">+ Otro género…</option>
      </select>
      <label>${archivos.length === 1 ? 'Nombre de la canción' : 'Nombre de cada canción'}</label>
      ${archivos.map((f, k) => `<div class="ed-fila"><input data-k="${k}" value="${BB.esc(nombreBonito(f))}"><small>${BB.esc(f.name)}</small></div>`).join('')}
      <div class="ed-pie"></div></div>`;
    const sel = m.querySelector('select'), pie = m.querySelector('.ed-pie');
    const cerrar = v => { m.remove(); document.removeEventListener('keydown', esc); ok(v); };
    const esc = e => { if(e.key === 'Escape') cerrar(null); };
    sel.onchange = () => {
      if(sel.value !== '__otro') return;
      const n = (prompt('Nombre del nuevo género:') || '').trim();
      if(!n){ sel.selectedIndex = 0; return; }
      const o = new Option(n, n, true, true); sel.insertBefore(o, sel.lastElementChild);
    };
    pie.appendChild(boton('Cancelar', () => cerrar(null)));
    pie.appendChild(boton('Agregar', () => {
      if(!sel.value || sel.value === '__otro'){ aviso('Elige el género de la canción.'); sel.focus(); return; }
      cerrar({ genero: sel.value, canciones: archivos.map((archivo, k) => ({ archivo,
        titulo: m.querySelector(`input[data-k="${k}"]`).value.trim() || nombreBonito(archivo) })) });
    }, 'prim'));
    m.addEventListener('click', e => { if(e.target === m) cerrar(null); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(m);
    (sugerido ? m.querySelector('input') : sel).focus();
  });
}
const generoActivo = () => { const g = $('#media-panel .chip[aria-pressed="true"]')?.dataset.g; return g && g !== 'Todas' ? g : ''; };
function repintarMedia(){ BB.pintarMedia(M); }

function decorarMedia(){
  const sec = seccionActiva(), lista = (M[sec] ||= []);
  const esAudio = sec === 'canciones';
  $$('#media-panel .media-card').forEach(card => {
    const i = card.dataset.i;
    if(i === '' || i == null){ card.remove(); return; }       // quita las tarjetas "Próximamente"
    const it = lista[+i]; if(!it) return;
    editable($('h4', card), v => { it.titulo = v; marcar('multimedia'); });
    editable($('.info p', card), v => { it.detalle = v; marcar('multimedia'); });
    /* desplegables: Enter hace un salto de línea (útil para la letra) */
    $$('.desplegable', card).forEach(d => {
      const campo = d.dataset.campo, txt = $('.texto', d);
      editable(txt, v => { it[campo] = v; marcar('multimedia'); }, { enter: () => { document.execCommand('insertLineBreak'); it[campo] = texto(txt); marcar('multimedia'); } });
      txt.dataset.vacio = campo === 'letra' ? '(escribe o pega aquí la letra)' : '(escribe aquí la historia de esta canción)';
    });
    if(Object.keys(it).some(k => vista.has(it[k]))) card.classList.add('ed-pendiente');
    const acc = Object.assign(document.createElement('div'), { className: 'ed-acciones' });
    if(esAudio){
      const sel = document.createElement('select');
      sel.innerHTML = generosDe(lista)
        .map(g => `<option${g === it.genero ? ' selected' : ''}>${BB.esc(g)}</option>`).join('');
      sel.onchange = () => { it.genero = sel.value; marcar('multimedia'); };
      sel.title = 'Género';
      acc.appendChild(sel);
      acc.appendChild(boton('🎵 Audio', async () => {
        const [f] = await elegirArchivo('audio/*'); if(!f) return;
        const ruta = await prepararSubida(f, 'canciones'); if(!ruta) return;
        it.audio = ruta; marcar('multimedia'); repintarMedia();
      }, 'chico'));
    } else {
      acc.appendChild(boton('🔗 Enlace', () => {
        const v = prompt('Pega el enlace del video (YouTube, Facebook, Instagram…):', it.enlace || ''); if(v == null) return;
        it.enlace = v.trim(); marcar('multimedia'); repintarMedia();
      }, 'chico'));
    }
    acc.appendChild(boton('🖼 Carátula', async () => {
      const [f] = await elegirArchivo('image/*'); if(!f) return;
      const ruta = await prepararSubida(f, 'caratulas', 600); if(!ruta) return;
      it.portada = ruta; marcar('multimedia'); repintarMedia();
    }, 'chico'));
    acc.appendChild(boton('Eliminar', () => {
      if(!confirm(`¿Quitar "${it.titulo}" de la página?`)) return;
      lista.splice(+i, 1); marcar('multimedia'); repintarMedia();
    }, 'chico peligro'));
    card.appendChild(acc);
  });

  /* tarjeta para agregar */
  const grid = $('#media-panel .media-grid');
  if(grid && !$('.ed-nueva', grid)){
    const nueva = Object.assign(document.createElement('div'), { className: 'media-card ed-nueva' });
    nueva.innerHTML = esAudio ? '＋<br>Agregar canciones<br><small>(puedes elegir varios mp3)</small>' : '＋<br>Agregar video';
    nueva.onclick = async () => {
      if(esAudio){
        const archivos = await elegirArchivo('audio/*', true); if(!archivos.length) return;
        const datos = await ventanaCanciones(archivos, generosDe(lista), generoActivo());
        if(!datos) return;
        let n = 0;
        for(const { archivo, titulo } of datos.canciones){
          const ruta = await prepararSubida(archivo, 'canciones'); if(!ruta) continue;
          lista.push({ titulo, genero: datos.genero, detalle: datos.genero.replace(/s$/, ''), audio: ruta, portada: '' });
          n++;
        }
        if(!n) return;
        lista.sort((a, b) => BB.alfabetico(a.titulo, b.titulo));
        aviso(`${n === 1 ? 'Se agregó 1 canción' : `Se agregaron ${n} canciones`} en "${datos.genero}", en orden alfabético. Recuerda presionar "Guardar cambios".`, 7000);
      } else {
        const enlace = prompt('Pega el enlace del video (YouTube, Facebook, Instagram…):'); if(!enlace) return;
        const titulo = prompt('Nombre del video:', '') || 'Video';
        lista.unshift({ titulo, detalle: '', enlace: enlace.trim() });
      }
      marcar('multimedia'); repintarMedia();
    };
    grid.prepend(nueva);
  }
  previsualizar($('#media-panel'));
}

/* ================= REPERTORIO (repertorio.json) ================= */
function repintarRep(enfocar){
  BB.pintarRep(R);
  /* se enfoca después de que la lista nueva quedó lista para editar */
  if(enfocar) setTimeout(() => {
    const el = $(`#rep-lista .rep-grupo[data-g="${enfocar[0]}"] li[data-i="${enfocar[1]}"] .nombre`);
    if(!el) return;
    el.focus(); el.scrollIntoView({ block: 'nearest' });
    const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }, 0);
}
function decorarRep(){
  $$('#rep-lista .rep-grupo').forEach(grupo => {
    const g = +grupo.dataset.g, gen = R.generos[g];
    editable($('h3', grupo), v => { gen.nombre = v; marcar('repertorio'); });
    $$('li', grupo).forEach(li => {
      const i = +li.dataset.i, nom = $('.nombre', li);
      editable(nom, v => { gen.canciones[i] = v; marcar('repertorio'); }, {
        enter: () => { gen.canciones.splice(i + 1, 0, ''); marcar('repertorio'); repintarRep([g, i + 1]); }
      });
      nom.addEventListener('keydown', e => {
        if(e.key === 'Backspace' && !texto(nom)){ e.preventDefault(); gen.canciones.splice(i, 1); marcar('repertorio'); repintarRep([g, Math.max(0, i - 1)]); }
      });
      /* al terminar de escribir una canción, la lista se vuelve a ordenar alfabéticamente */
      nom.addEventListener('focus', () => { nom.dataset.antes = texto(nom); });
      nom.addEventListener('blur', () => {
        if(texto(nom) === nom.dataset.antes) return;
        setTimeout(() => {
          if(!nom.isConnected) return;
          /* si el cursor pasó a otra canción, se mantiene en ella después de reordenar */
          const otro = document.activeElement?.closest?.('#rep-lista li');
          const sig = otro ? [+otro.closest('.rep-grupo').dataset.g, +otro.dataset.i] : null;
          repintarRep(sig);
        }, 0);
      });
      const x = boton('✕', () => { gen.canciones.splice(i, 1); marcar('repertorio'); repintarRep(); }, 'ed-x');
      x.className = 'ed-x'; x.title = 'Quitar canción';
      li.appendChild(x);
    });
    const add = boton('+ Agregar canción', () => { gen.canciones.push(''); marcar('repertorio'); repintarRep([g, gen.canciones.length - 1]); }, 'chico ed-agregar');
    grupo.appendChild(add);
    const del = boton('Quitar este género', () => {
      if(!confirm(`¿Quitar el género "${gen.nombre}" con sus ${gen.canciones.length} canciones?`)) return;
      R.generos.splice(g, 1); marcar('repertorio'); repintarRep();
    }, 'chico peligro ed-agregar');
    del.style.marginLeft = '8px';
    grupo.appendChild(del);
  });
}
const lista = $('#rep-lista');
if(!$('.ed-genero')){
  const b = boton('+ Agregar género', () => {
    const n = prompt('Nombre del nuevo género:'); if(!n) return;
    R.generos.push({ nombre: n.trim(), canciones: [''] }); marcar('repertorio'); repintarRep([R.generos.length - 1, 0]);
  }, 'ed-genero');
  b.style.margin = '24px auto 0'; b.style.display = 'block';
  lista.after(b);
}

/* volver a decorar cada vez que la página se repinta (pestañas, filtros, búsqueda) */
new MutationObserver(decorarMedia).observe($('#media-panel'), { childList: true });
new MutationObserver(decorarRep).observe(lista, { childList: true });

/* ================= GUARDAR ================= */
const limpiar = {
  sitio: () => {
    const s = structuredClone(S);
    ['eventos', 'shows', 'completa'].forEach(k => { if(s.reserva?.[k]) s.reserva[k] = s.reserva[k].filter(Boolean); });
    if(s.baron?.parrafos) s.baron.parrafos = s.baron.parrafos.filter(Boolean);
    return s;
  },
  multimedia: () => ({ ...M, canciones: [...(M.canciones || [])].sort((a, b) => BB.alfabetico(a.titulo, b.titulo)) }),
  repertorio: () => ({ ...R, generos: R.generos.map(g => ({ ...g, canciones: g.canciones.map(c => c.trim()).filter(Boolean).sort(BB.alfabetico) })) }),
};
function archivosParaGuardar(){
  const out = [];
  for(const f of cambiados) out.push({ ruta: `content/${f}.json`, datos: new Blob([JSON.stringify(limpiar[f](), null, 2) + '\n'], { type: 'application/json' }) });
  const todo = out.map(o => o.ruta).join() + JSON.stringify([S, M]);
  for(const [ruta, file] of pendientes) if(todo.includes(ruta)) out.push({ ruta, datos: file });
  return out;
}
const aBase64 = blob => new Promise((ok, mal) => {
  const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = mal; r.readAsDataURL(blob);
});

/* inicio de sesión con GitHub: en Netlify usa su servicio; en Cloudflare Pages usa
   las funciones propias del sitio (/auth y /callback, carpeta functions/) */
function iniciarSesion(){
  const guardado = sessionStorage.getItem('bb-token');
  if(guardado) return Promise.resolve(guardado);
  const enNetlify = location.hostname.endsWith('netlify.app');
  const base = enNetlify ? 'https://api.netlify.com' : location.origin;
  const w = window.open(`${base}/auth?provider=github&site_id=${location.hostname}&scope=repo`, 'Iniciar sesión con GitHub', 'width=960,height=640');
  return new Promise((ok, mal) => {
    const escuchar = e => {
      if(e.origin !== base || typeof e.data !== 'string') return;
      if(e.data === 'authorizing:github'){ w?.postMessage(e.data, e.origin); return; }
      const m = e.data.match(/^authorization:github:(success|error):(.+)$/);
      if(!m) return;
      window.removeEventListener('message', escuchar); w?.close();
      const d = JSON.parse(m[2]);
      if(m[1] === 'success' && d.token){ sessionStorage.setItem('bb-token', d.token); ok(d.token); }
      else mal(new Error(d.message || 'No se pudo iniciar sesión con GitHub.'));
    };
    window.addEventListener('message', escuchar);
    const vigilar = setInterval(() => { if(w && w.closed){ clearInterval(vigilar); setTimeout(() => mal(new Error('Se cerró la ventana de inicio de sesión.')), 800); } }, 600);
  });
}
async function subirAGithub(token, archivos){
  const api = async (ruta, opciones = {}) => {
    /* cache: 'no-store' → nunca usar una respuesta guardada (GitHub las deja en caché 60 s
       y con una versión vieja de la rama el guardado falla con 422) */
    const r = await fetch(`https://api.github.com/repos/${REPO}${ruta}`, { ...opciones, cache: 'no-store',
      headers: { Authorization: `token ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } });
    if(r.status === 401){ sessionStorage.removeItem('bb-token'); throw new Error('La sesión expiró. Vuelve a guardar para iniciar sesión.'); }
    if(!r.ok){ const e = new Error(`GitHub respondió ${r.status}: ${(await r.json().catch(() => ({}))).message || ''}`); e.status = r.status; throw e; }
    return r.json();
  };
  const arbol = [];
  let n = 0;
  for(const a of archivos){
    estado(`Subiendo ${++n} de ${archivos.length}…`);
    const blob = await api('/git/blobs', { method: 'POST', body: JSON.stringify({ content: await aBase64(a.datos), encoding: 'base64' }) });
    arbol.push({ path: a.ruta, mode: '100644', type: 'blob', sha: blob.sha });
  }
  /* si la rama cambió mientras tanto (otro guardado), se reintenta sobre la versión nueva */
  for(let intento = 1; ; intento++){
    estado('Publicando…');
    const ref = await api(`/git/ref/heads/${RAMA}`);
    const base = await api(`/git/commits/${ref.object.sha}`);
    const tree = await api('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree: arbol }) });
    const commit = await api('/git/commits', { method: 'POST', body: JSON.stringify({
      message: `Cambios desde el modo edición (${new Date().toLocaleString('es-CO')})`, tree: tree.sha, parents: [ref.object.sha] }) });
    try {
      await api(`/git/refs/heads/${RAMA}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
      return;
    } catch(err){
      if(err.status !== 422 || intento >= 4) throw err;
      await new Promise(r => setTimeout(r, 1500 * intento));
    }
  }
}
async function guardar(){
  const archivos = archivosParaGuardar();
  if(!archivos.length){ aviso('No hay cambios para guardar.'); return; }
  const sesion = LOCAL ? null : iniciarSesion();   // se abre la ventana ya, con el clic
  const btn = $('.ed-guardar'); btn.disabled = true;
  try {
    if(LOCAL){
      let n = 0;
      for(const a of archivos){
        estado(`Guardando ${++n} de ${archivos.length}…`);
        const r = await fetch(a.ruta, { method: 'PUT', body: a.datos });
        if(!r.ok) throw new Error(`No se pudo guardar ${a.ruta} (${r.status})`);
      }
    } else {
      estado('Iniciando sesión…');
      await subirAGithub(await sesion, archivos);
    }
    cambiados.clear(); pendientes.clear();
    $$('.ed-pendiente').forEach(c => c.classList.remove('ed-pendiente'));
    aviso(LOCAL ? '✔ Guardado en esta computadora.' : '✔ Guardado. La página pública se actualiza en uno o dos minutos.', 7000);
  } catch(err){
    aviso('No se pudo guardar: ' + err.message, 9000);
  } finally { btn.disabled = false; barra(); }
}

/* ================= BARRA INFERIOR ================= */
const b = Object.assign(document.createElement('div'), { className: 'ed-barra' });
b.innerHTML = '<span class="ed-titulo">✎ MODO EDICIÓN</span><span class="ed-estado"></span>';
b.appendChild(boton('Guardar cambios', guardar, 'prim ed-guardar'));
b.appendChild(boton('Ver página', () => window.open('./', '_blank'), 'ed-ver'));
b.appendChild(boton('Salir', () => { if(cuenta() && !confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) return; cambiados.clear(); pendientes.clear(); location.href = './'; }));
document.body.appendChild(b);
function cuenta(){ return cambiados.size + [...pendientes.keys()].length; }
function estado(t){ $('.ed-estado', b).textContent = t; }
function barra(){
  const n = cuenta();
  estado(n ? `Hay cambios sin guardar` : 'Toca cualquier texto para cambiarlo');
  $('.ed-guardar', b).disabled = !n;
}
window.addEventListener('beforeunload', e => { if(cuenta()){ e.preventDefault(); e.returnValue = ''; } });

/* se vuelve a pintar Multimedia para que aparezcan los desplegables vacíos (historia, letra) */
decorarSitio(); repintarMedia(); decorarRep(); barra();
aviso(LOCAL ? 'Modo edición (prueba local): los cambios se guardan en esta computadora.'
            : 'Modo edición: toca cualquier texto, foto o canción para cambiarlo. Al terminar presiona "Guardar cambios".', 6000);
})();
