/* Chat de las páginas de los QR. Contesta solo con los PDF de este piso (servidor: neelo-chat-qr). */
(function () {
  var api = document.currentScript.dataset.api;
  var piso = (location.pathname.match(/ES-\d\d-\d\d-\d{3}/) || [])[0];
  var main = document.querySelector('main');
  if (!api || !piso || !main) return;

  var css = document.createElement('style');
  css.textContent =
    '.ch-abrir{display:flex;align-items:center;gap:14px;width:100%;background:#0D3B66;color:#fff;border:0;border-radius:12px;' +
    'padding:16px 18px;margin:20px 0 12px;font-size:16px;font-weight:600;line-height:1.3;font-family:inherit;text-align:left;cursor:pointer}' +
    '.ch-abrir svg{flex:none;width:34px;height:34px;padding:7px;border-radius:8px;background:rgba(255,255,255,.16)}' +
    '.ch-abrir small{display:block;font-weight:400;font-size:13px;opacity:.85;margin-top:2px}' +
    '.ch{background:#fff;border:1px solid #dfe3ea;border-radius:12px;margin:20px 0 12px;overflow:hidden}' +
    '.ch[hidden],.ch-abrir[hidden]{display:none}' +
    '.ch h2{margin:0;padding:14px 16px;font-size:16px;font-weight:600;border-bottom:1px solid #dfe3ea}' +
    '.ch-hilo{max-height:55vh;overflow-y:auto;padding:14px 16px 4px}' +
    '.ch-m{margin:0 0 10px;padding:10px 13px;border-radius:12px;font-size:15px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;width:fit-content;max-width:88%}' +
    '.ch-chat{background:#eef2f7;border-bottom-left-radius:3px}' +
    '.ch-yo{background:#0D3B66;color:#fff;margin-left:auto;border-bottom-right-radius:3px}' +
    '.ch-espera{color:#4a5568}' +
    '.ch form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #dfe3ea}' +
    '.ch input{flex:1;min-width:0;border:1px solid #c3cad5;border-radius:10px;padding:12px;font-size:16px;font-family:inherit;color:#0D3B66}' +
    '.ch form button{border:0;border-radius:10px;background:#0D3B66;color:#fff;padding:0 16px;font-size:15px;font-weight:600;font-family:inherit;cursor:pointer}' +
    '.ch form button:disabled{opacity:.45}' +
    '.ch-aviso{margin:0;padding:0 16px 14px;font-size:12px;line-height:1.45;color:#4a5568}' +
    '.ch :focus-visible,.ch-abrir:focus-visible{outline:3px solid #7aa7d6;outline-offset:2px}';
  document.head.appendChild(css);

  function el(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  }

  var abrir = el('button', 'ch-abrir');
  abrir.type = 'button';
  abrir.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z"/></svg>';
  var rotulo = el('span', '', 'Pregúntanos · Ask us');
  rotulo.appendChild(el('small', '', 'Respuestas sobre este piso, en tu idioma · In your language'));
  abrir.appendChild(rotulo);

  var caja = el('section', 'ch');
  caja.hidden = true;
  caja.setAttribute('aria-label', 'Chat');
  caja.appendChild(el('h2', '', 'Pregúntanos · Ask us'));
  var hilo = el('div', 'ch-hilo');
  hilo.setAttribute('aria-live', 'polite');
  caja.appendChild(hilo);
  var form = el('form');
  var campo = el('input');
  campo.maxLength = 550;
  campo.autocomplete = 'off';
  campo.placeholder = '¿Cuál es el wifi? · Wi-Fi?';
  campo.setAttribute('aria-label', 'Tu pregunta · Your question');
  var enviar = el('button', '', 'Enviar');
  form.append(campo, enviar);
  caja.appendChild(form);
  caja.appendChild(el('p', 'ch-aviso',
    'Asistente automático: puede equivocarse y manda lo que dicen los documentos. No escribas datos personales. En una emergencia, llama al 112.\n'));
  caja.appendChild(el('p', 'ch-aviso',
    'Automated assistant: it can make mistakes, and the documents prevail. Do not share personal data. In an emergency, call 112.'));

  main.append(abrir, caja);

  function poner(de, texto) {
    var m = el('p', 'ch-m ch-' + de, texto);
    hilo.appendChild(m);
    hilo.scrollTop = hilo.scrollHeight;
    return m;
  }

  var ERRORES = {
    limite: 'Ahora hay demasiadas preguntas. Prueba más tarde o mira los documentos de arriba.\nToo many questions right now. Try later or check the documents above.',
    otro: 'Ahora no puedo contestar. Mira los documentos de arriba o escríbenos por la app de huésped.\nI can\'t answer right now. Check the documents above or message us in the Guest App.'
  };
  var mensajes = [], ocupado = false;

  abrir.addEventListener('click', function () {
    abrir.hidden = true;
    caja.hidden = false;
    if (!hilo.childNodes.length) poner('chat', 'Hola. Pregúntame lo que quieras sobre el piso o las normas.\nHi. Ask me anything about the flat or the house rules.');
    campo.focus();
  });

  // El modelo a veces contesta en español a quien pregunta en otro idioma: se le dice cuál es.
  var IDIOMAS = [
    ['Responde en español.', /[¿¡ñ]|\b(el|los|las|una|qué|que|cómo|como|cuándo|cuando|dónde|donde|cuál|cual|es|hay|puedo|tengo|hago|mi|del|por|para|gracias|hola|está|piso|basura|limpieza|clave)\b/gi],
    ['Answer in English.', /\b(the|is|are|what|when|where|how|who|which|can|do|does|i|my|we|to|of|in|there|it|have|should|hello|hi|thanks|please|time|rubbish|trash|cleaning|password)\b/gi],
    ['Réponds en français.', /\b(le|les|des|est|quel|quelle|quand|où|comment|je|nous|puis|peut|ma|mon|et|pour|avec|bonjour|merci|ménage|poubelle|poubelles)\b/gi],
    ['Rispondi in italiano.', /\b(il|gli|è|qual|quando|dove|come|posso|ho|mio|mia|della|per|che|cosa|ciao|grazie|spazzatura|pulizie)\b/gi],
    ['Antworte auf Deutsch.', /\b(der|die|das|ist|wann|wo|wie|was|ich|wir|kann|mein|meine|und|für|mit|hallo|danke|müll|passwort)\b/gi],
    ['Responde em português.', /[ãõ]|\b(o|os|um|uma|quando|onde|como|qual|posso|eu|meu|minha|não|para|lixo|limpeza|senha|obrigado|obrigada|olá)\b/gi]
  ];
  function conIdioma(lista) {
    var ultimo = lista[lista.length - 1], mejor = null, puntos = 0, empate = false;
    IDIOMAS.forEach(function (i) {
      var n = (ultimo.texto.match(i[1]) || []).length;
      if (n > puntos) { mejor = i[0]; puntos = n; empate = false; } else if (n === puntos) empate = true;
    });
    if (!mejor || empate) return lista;
    return lista.slice(0, -1).concat({ de: 'yo', texto: ultimo.texto + '\n\n(' + mejor + ')' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var texto = campo.value.trim();
    if (!texto || ocupado) return;
    ocupado = enviar.disabled = true;
    campo.value = '';
    poner('yo', texto);
    var espera = poner('chat', '…');
    espera.classList.add('ch-espera');
    mensajes.push({ de: 'yo', texto: texto });
    var corte = new AbortController();
    var reloj = setTimeout(function () { corte.abort(); }, 60000);
    fetch(api + '/preguntar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ piso: piso, mensajes: conIdioma(mensajes.slice(-9)) }),
      signal: corte.signal
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.respuesta) throw new Error(d.error);
      espera.textContent = d.respuesta;
      mensajes.push({ de: 'chat', texto: d.respuesta });
    }).catch(function (e) {
      mensajes.pop();
      espera.textContent = ERRORES[e.message] || ERRORES.otro;
    }).finally(function () {
      clearTimeout(reloj);
      espera.classList.remove('ch-espera');
      ocupado = enviar.disabled = false;
      hilo.scrollTop = Math.max(0, espera.offsetTop - hilo.offsetTop - 60);
    });
  });
})();
