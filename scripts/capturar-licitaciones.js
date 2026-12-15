(() => {
  'use strict';

  // Read the open page and build a local download. Never open a link or send a request.
  const clean = (text) => text?.replace(/\s+/g, ' ').trim() || null;
  const visible = (node) => node && node.getClientRects().length > 0
    && !node.closest('[hidden], [aria-hidden="true"]') && getComputedStyle(node).visibility === 'visible';
  const read = (node) => visible(node) ? clean(node.innerText) : null;
  const readAll = (root, selector) => Array.from(root.querySelectorAll(selector), read).filter(Boolean).join(' ') || null;
  const isPlacsp = (host) => /^(?:www\.)?contrataciondel(?:estado\.es|sectorpublico\.gob\.es)$/.test(host);

  function publicUrl(href) {
    if (!href || href.startsWith('#')) return null;
    try {
      const url = new URL(href, location.href);
      if (url.protocol !== 'https:' || url.username || url.password) return null;
      const keys = isPlacsp(url.hostname) && url.pathname === '/wps/poc'
        && url.searchParams.get('uri') === 'deeplink:detalle_licitacion'
        ? ['uri', 'idEvl']
        : isPlacsp(url.hostname) && url.pathname.endsWith('/GetDocumentByIdServlet')
          ? ['cifrado', 'DocumentIdParam'] : [];
      for (const key of new Set(url.searchParams.keys())) {
        if (!keys.includes(key)) url.searchParams.delete(key);
      }
      url.hash = '';
      // Portal redirects may embed opaque navigation state in the path.
      url.pathname = url.pathname.replace(/\/!ut\/p\/.*$/i, '/');
      return url.href;
    } catch {
      return null;
    }
  }

  function documentLinks(root, selector, getLabel) {
    const links = new Map();
    for (const link of root.querySelectorAll(selector)) {
      if (!visible(link)) continue;
      const url = publicUrl(link.getAttribute('href'));
      if (!url || links.has(url)) continue;
      links.set(url, { url, label: getLabel(link) });
    }
    return [...links.values()];
  }

  function fieldsByLabel(root, selector, values) {
    return Array.from(root.querySelectorAll(selector)).flatMap((node) => {
      const label = read(node);
      const value = label && values(node.parentElement);
      return value ? [{ label, value }] : [];
    });
  }

  function field(fields, label) {
    return fields.find((entry) => label.test(entry.label))?.value ?? null;
  }

  function madrid() {
    if (/^\/contratos\/?$/.test(location.pathname)) {
      const rows = document.querySelectorAll('.contratos-result > ul > li');
      return [...rows].flatMap((row) => {
        const link = row.querySelector('a[href*="/contrato-publico/"]');
        const title = read(link);
        const url = title && publicUrl(link.getAttribute('href'));
        if (!url) return [];
        const fields = fieldsByLabel(row, '.views-label', (parent) => read(parent.querySelector('.field-content')));
        return [{ title, url, expediente: field(fields, /^Número (?:de )?expediente\b/i),
          organo: field(fields, /^Entidad adjudicadora\b/i), fields, documents: [] }];
      });
    }
    if (!/^\/contrato-publico\/[^/]+\/?$/.test(location.pathname)) return [];
    const root = document.querySelector('main');
    if (!root) return [];
    const fields = fieldsByLabel(root, '#pcon-convocatoria .field__label, #pcon-convocatoria .views-label',
      (parent) => readAll(parent, '.field__item, .field-content'));
    for (const node of root.querySelectorAll('.node-dates > div')) {
      const match = /^([^:]+):\s*(.+)$/.exec(read(node) || '');
      if (match) fields.push({ label: match[1], value: match[2] });
    }
    const expediente = field(fields, /^Número de expediente$/i);
    if (!expediente) return [];
    const documents = documentLinks(root, 'a[href^="/medias/"][href$="/download"]',
      (link) => read(link.closest('.views-row')?.querySelector('.field--name-field-titulo')) || read(link));
    return [{ title: read(document.querySelector('h1.page-title')) || field(fields, /^Objeto del contrato$/i),
      url: publicUrl(location.href), expediente,
      organo: field(fields, /^Entidad adjudicadora$/i), fields, documents }];
  }

  function placsp() {
    const label = document.querySelector('[id$=":form1:label_Expediente"]');
    if (!visible(label)) return [];
    const fields = fieldsByLabel(document, '[id*=":form1:label_"]', (parent) => [...parent.children]
      .slice(1).map(read).filter(Boolean).join(' ') || null)
      .filter(({ label }) => !/^Enlace a la licitación$/i.test(label));
    const expediente = field(fields, /^Expediente$/i);
    const title = field(fields, /^Objeto del contrato$/i);
    const official = [...document.querySelectorAll('a[id$=":form1:link_EnlaceLicPLACE"]')].find(visible);
    const url = publicUrl(official?.getAttribute('href') || location.href);
    if (!expediente || !title || !url) return [];
    const documents = documentLinks(document, 'a[href*="/GetDocumentByIdServlet?"]',
      (link) => [read(link.closest('tr')?.querySelector('.tipoDocumento')), read(link)]
        .filter(Boolean).join(' · ') || clean(link.querySelector('img')?.alt));
    return [{ title, url, expediente, organo: field(fields, /^Órgano de contratación$/i), fields, documents }];
  }

  const host = location.hostname;
  const portal = /^(?:www\.)?contratos-publicos\.comunidad\.madrid$/.test(host) ? 'madrid'
    : isPlacsp(host) ? 'placsp' : 'seleccion';
  const items = portal === 'madrid' ? madrid() : portal === 'placsp' ? placsp() : [];
  const pageUrl = portal === 'placsp' && items.length ? items[0].url : publicUrl(location.href);
  const selection = !items.length && clean(window.getSelection()?.toString());
  if (!pageUrl || (!items.length && !selection)) {
    console.warn('Captura de licitaciones: abre un listado o una ficha con resultados visibles. En cualquier página, puedes seleccionar a mano el texto público que quieras guardar. No se ha descargado nada.');
    return;
  }
  const capturedAt = new Date().toISOString();
  const capture = {
    schema: 'impulsax-captura-manual/1',
    portal,
    captured_at: capturedAt,
    page_url: pageUrl,
    page_title: clean(document.title),
    items,
    selected_text: selection || null,
  };
  const json = JSON.stringify(capture, null, 2);
  if (new Blob([json]).size > 2_000_000) {
    console.warn('Captura de licitaciones: la captura supera 2 MB. Reduce la selección o captura una ficha por vez.');
    return;
  }
  const objectUrl = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = objectUrl;
  download.download = `impulsax-${portal}-${capturedAt.replace(/[:.]/g, '-')}.json`;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  console.info(`Captura de licitaciones: captura preparada (${items.length ? `${items.length} expedientes` : 'texto seleccionado'}).`);
})();
