/* Presentación de los PDF (resumen y proforma); no calcula precios. */
(function () {
  const brand = {
    web: 'www.tupluslatam.com',
    tagline: 'Servicios digitales y desarrollo de software',
    included: ['Diseño responsive', 'Certificado SSL', 'SEO técnico base', 'Formulario de contacto', 'Botón de WhatsApp',
      'Mapa de ubicación', 'Optimización y seguridad básica', 'Garantía de 30 días', 'Configuración de hosting y dominio básico'],
    phases: [['Planificación y diseño', 'Alcance, materiales y propuesta visual.'], ['Desarrollo', 'Construcción o configuración del proyecto.'],
      ['Pruebas y revisión', 'Ajustes sobre el alcance aprobado.'], ['Publicación', 'Entrega y puesta en línea.']],
    conditions: [
      'Estimación orientativa: el alcance y el precio final se confirman en la propuesta.',
      'Forma de pago, revisiones y vigencia: por confirmar.',
      'Garantía de 30 días para defectos del alcance aprobado.',
      'Dominio, alojamiento, pasarelas y otros servicios de terceros: condiciones y cargos por confirmar.'
    ],
    next: 'Confirma el alcance, comparte tus materiales y coordinamos el inicio.'
  };
  const dark = [18, 44, 61], gold = [196, 154, 80], goldSoft = [246, 238, 220], ink = [28, 52, 67], muted = [96, 112, 122],
    soft = [245, 246, 244], rule = [222, 227, 226], white = [255, 255, 255], pale = [198, 210, 218];
  const LEFT = 14, RIGHT = 196, WIDTH = 182, LIMIT = 272;

  // Las fuentes estándar del PDF no tienen todos los signos: se cambian los habituales y se quitan los demás.
  const clean = value => String(value ?? '').replace(/[\r\n\t  ]+/g, ' ').replace(/−/g, '-').replace(/→/g, '>')
    .replace(/[^\x20-\x7e¡-ÿ€–—‘’“”•…]/g, '').trim();
  const slug = value => clean(value).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 45) || 'cliente';
  const phoneText = digits => String(digits || '').replace(/^(\d{2})(\d{3})(\d{3})(\d{3})$/, '+$1 $2 $3 $4');

  function loadLogo() {
    return new Promise(resolve => {
      const logo = new Image();
      logo.onload = () => resolve(logo);
      logo.onerror = () => resolve(null);
      logo.src = 'imagenes/marca/logo.svg';
    });
  }
  // El logo es SVG: se dibuja en un lienzo para pasarlo al PDF como PNG nítido.
  function logoData(logo) {
    if (!logo || !logo.naturalWidth) return null;
    try {
      const canvas = document.createElement('canvas'); canvas.width = 1086; canvas.height = 362;
      canvas.getContext('2d').drawImage(logo, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/png'); canvas.width = canvas.height = 0; return data;
    } catch (_) { return null; }
  }

  // jsPDF pesa ~360 KB: se descarga solo cuando alguien pide un PDF, no al abrir el cotizador.
  let pdfLibrary = null;
  function loadPdfLibrary() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
    if (!pdfLibrary) pdfLibrary = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'js/vendor/jspdf.umd.min.js?v=2.5.1';
      script.onload = resolve;
      script.onerror = () => { pdfLibrary = null; reject(new Error('No está disponible la biblioteca PDF')); };
      document.head.appendChild(script);
    });
    return pdfLibrary;
  }

  /* Piezas compartidas por los dos documentos. */
  async function createDocument(q, { title, note, number }) {
    await loadPdfLibrary();
    const PDF = window.jspdf && window.jspdf.jsPDF;
    if (!PDF) throw new Error('No está disponible la biblioteca PDF');
    const logo = logoData(await loadLogo());
    const doc = new PDF({ format: 'a4', unit: 'mm', compress: true });
    doc.setProperties({ title: `${title} ${number}`, author: 'TUPLUS', subject: clean(q.service) });
    let y = 0;

    const font = (size, bold, color = ink) => doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color);
    const text = (value, x, top, opts) => doc.text(clean(value), x, top, opts);
    const wrap = (value, width) => doc.splitTextToSize(clean(value), width);

    // Portada: franja de marca con el logo y los datos del documento. Páginas siguientes: franja baja.
    function header(first) {
      const h = first ? 36 : 23;
      doc.setFillColor(...dark).rect(0, 0, 210, h, 'F');
      doc.setFillColor(...gold).rect(0, h, 210, 1.2, 'F');
      const box = first ? { y: 6, w: 66, h: 24 } : { y: 4, w: 43, h: 15 };
      doc.setFillColor(...white).roundedRect(LEFT, box.y, box.w, box.h, 2.5, 2.5, 'F');
      if (logo) doc.addImage(logo, 'PNG', LEFT + 2, box.y + (box.h - (box.w - 4) / 3) / 2, box.w - 4, (box.w - 4) / 3, 'tuplus-logo');
      else { font(first ? 20 : 13, true, dark); text('TUPLUS', LEFT + box.w / 2, box.y + box.h / 2 + 2.5, { align: 'center' }); }
      const right = { align: 'right' };
      if (first) {
        font(17, true, white); text(title, RIGHT, 13.5, right);
        font(9, true, gold); text(`N.° ${number}`, RIGHT, 20, right);
        font(8.5, false, pale); text(`Fecha de emisión: ${q.date}`, RIGHT, 25, right);
        font(7.8, false, pale); text(brand.tagline, RIGHT, 31, right);
        y = 43.5;
      } else {
        font(11, true, white); text(title, RIGHT, 11, right);
        font(8, false, pale); text(`N.° ${number}  ·  ${q.date}`, RIGHT, 16.5, right);
        y = 33;
      }
      if (first && note) {
        font(8.5, true, ink);
        const lines = wrap(note, WIDTH - 10);
        const height = lines.length * 4 + 4;
        doc.setFillColor(...goldSoft).roundedRect(LEFT, y - 3, WIDTH, height, 1.5, 1.5, 'F');
        doc.text(lines, 105, y + 1.3, { align: 'center' });
        y += height + 2.5;
      }
    }
    function newPage() { doc.addPage(); header(false); }
    function ensure(height, onBreak) {
      if (y + height <= LIMIT) return;
      newPage(); if (onBreak) onBreak();
    }
    function section(label, space = 18) {
      ensure(space);
      font(10.5, true, dark); text(label.toUpperCase(), LEFT, y + 1);
      doc.setDrawColor(...gold).setLineWidth(.7).line(LEFT, y + 3.5, LEFT + 14, y + 3.5);
      doc.setDrawColor(...rule).setLineWidth(.2).line(LEFT + 14, y + 3.5, RIGHT, y + 3.5);
      y += 8.5;
    }
    function paragraph(value, { bold = false, color = ink, size = 9, after = 2 } = {}) {
      font(size, bold, color);
      for (const line of wrap(value, WIDTH)) { ensure(5); font(size, bold, color); doc.text(line, LEFT, y); y += size * .5; }
      y += after;
    }
    // Lista con viñetas doradas en dos o tres columnas.
    function bullets(items, count = 2, size = 9) {
      const step = (WIDTH + 4) / count;
      for (let i = 0; i < items.length; i += count) {
        font(size, false);
        const cells = items.slice(i, i + count).map(item => wrap(item, step - 11));
        const height = Math.max(...cells.map(c => c.length)) * size * .45 + 1.1;
        ensure(height);
        cells.forEach((lines, col) => {
          const x = LEFT + col * step;
          doc.setFillColor(...gold).circle(x + 1.2, y - 1.1, .75, 'F');
          font(size, false); doc.text(lines, x + 4.5, y);
        });
        y += height;
      }
      y += 3;
    }
    // Dos fichas lado a lado con pares «etiqueta: valor».
    function cards(left, right) {
      const measure = card => card.rows.filter(r => r[1]).map(([label, value]) => { font(9, false); return [label, wrap(value, 56)]; });
      const columns = [left, right].map(card => ({ title: card.title, rows: measure(card) }));
      const height = Math.max(...columns.map(c => c.rows.reduce((sum, r) => sum + r[1].length * 4.2 + .9, 0))) + 11;
      ensure(height + 4);
      columns.forEach((column, i) => {
        const x = LEFT + i * 93;
        doc.setFillColor(...soft).roundedRect(x, y - 3, 89, height, 2, 2, 'F');
        doc.setFillColor(...gold).rect(x, y - 3, 1.4, height, 'F');
        font(9, true, gold); text(column.title.toUpperCase(), x + 5, y + 2);
        let top = y + 8.5;
        column.rows.forEach(([label, lines]) => {
          font(8, false, muted); text(label, x + 5, top);
          font(9, false); doc.text(lines, x + 30, top);
          top += lines.length * 4.2 + .9;
        });
      });
      y += height + 3.5;
    }
    // Tabla; columns = [{label, width, align}] y cada fila trae el mismo número de celdas.
    function table(columns, rows) {
      const head = () => {
        doc.setFillColor(...dark).rect(LEFT, y - 3.5, WIDTH, 8, 'F');
        let x = LEFT;
        columns.forEach(c => {
          font(8.5, true, white);
          text(c.label, c.align === 'right' ? x + c.width - 3 : x + 3, y + 1.5, c.align === 'right' ? { align: 'right' } : undefined);
          x += c.width;
        });
        y += 9;
      };
      ensure(22); head();
      rows.forEach((row, index) => {
        const cells = row.map((cell, i) => {
          const [main, detail] = Array.isArray(cell) ? cell : [cell];
          const strong = Array.isArray(cell); font(9, strong); const lines = wrap(main, columns[i].width - 6);
          font(7.8, false); const extra = detail ? wrap(detail, columns[i].width - 6) : [];
          return { lines, extra, strong };
        });
        const height = Math.max(...cells.map(c => c.lines.length * 4.2 + c.extra.length * 3.5)) + 2.4;
        ensure(height + 1, head);
        if (index % 2) doc.setFillColor(...soft).rect(LEFT, y - 3.5, WIDTH, height, 'F');
        let x = LEFT;
        cells.forEach((cell, i) => {
          const right = columns[i].align === 'right', at = right ? x + columns[i].width - 3 : x + 3, opts = right ? { align: 'right' } : undefined;
          font(9, cell.strong); cell.lines.forEach((line, n) => doc.text(line, at, y + n * 4.2, opts));
          font(7.8, false, muted); cell.extra.forEach((line, n) => doc.text(line, at, y + cell.lines.length * 4.2 + n * 3.5 - .3, opts));
          x += columns[i].width;
        });
        y += height;
        doc.setDrawColor(...rule).setLineWidth(.2).line(LEFT, y - 3.5, RIGHT, y - 3.5);
      });
      y += 3;
    }
    // Totales a la derecha; a la izquierda, lo que se cobra aparte (costos recurrentes).
    function totals(totalLabel, aside) {
      const rows = [['Subtotal', q.subtotal]];
      if (q.discount) rows.push([`Descuento · ${q.discount.label}`, `- ${q.discount.amount}`], ['Base con descuento', q.base]);
      if (q.tax) rows.push(['IGV (18 %)', q.tax]);
      const items = aside ? aside.items.map(item => { font(9, false); return wrap(item, 82); }) : [];
      font(7.6, false);
      const notes = items.length ? aside.notes.flatMap(n => wrap(n, 82)) : [];
      const asideHeight = items.length ? 9 + items.reduce((sum, l) => sum + l.length * 4.2, 0) + notes.length * 3.4 + 3 : 0;
      const height = Math.max(rows.length * 6 + 20, asideHeight);
      ensure(height + 3);
      const top = y;
      if (items.length) {
        doc.setFillColor(...soft).roundedRect(LEFT, top - 3.5, 90, asideHeight, 2, 2, 'F');
        font(8.5, true, gold); text(aside.title.toUpperCase(), LEFT + 4, top + 1.5);
        let line = top + 7.5;
        items.forEach(lines => { font(9, false); doc.text(lines, LEFT + 4, line); line += lines.length * 4.2; });
        font(7.6, false, muted); notes.forEach(value => { doc.text(value, LEFT + 4, line + .5); line += 3.4; });
      }
      rows.forEach(([label, value]) => {
        font(9, false, muted); text(label, 118, y);
        font(9.5, false); text(value, RIGHT - 3, y, { align: 'right' });
        y += 6;
      });
      doc.setFillColor(...dark).roundedRect(112, y - 2.5, 84, 12, 2, 2, 'F');
      doc.setFillColor(...gold).rect(112, y - 2.5, 1.6, 12, 'F');
      font(10, true, white); text(totalLabel, 118, y + 5);
      font(13, true, white); text(q.total, RIGHT - 3, y + 5.2, { align: 'right' });
      y += 14.5;
      font(8, false, muted); text(q.tax ? 'Precios con IGV incluido en el total.' : 'IGV no incluido.', RIGHT - 3, y, { align: 'right' });
      y = Math.max(y + 7, top + asideHeight + 4);
    }
    function finish(fileName) {
      const pages = doc.getNumberOfPages();
      for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        doc.setFillColor(...dark).rect(0, 281, 210, 16, 'F');
        doc.setFillColor(...gold).rect(0, 281, 210, .8, 'F');
        font(10, true, white); text('TUPLUS', LEFT, 289);
        font(8.5, false, white);
        text([brand.web, q.whatsapp && `WhatsApp ${phoneText(q.whatsapp)}`].filter(Boolean).join('   ·   '), 105, 289, { align: 'center' });
        text(`Página ${page} de ${pages}`, RIGHT, 289, { align: 'right' });
      }
      return { doc, fileName };
    }

    header(true);
    return { section, paragraph, bullets, cards, table, totals, finish, newPage };
  }

  const clientCard = q => ({ title: 'Cliente', rows: [['Nombre', q.client || 'Particular'], ['Empresa', q.company], ['País', q.country], ['Correo', q.email], ['Teléfono', q.phone]] });
  const stamp = q => `${q.date.split('/').reverse().join('')}-${q.time}`;
  const fileName = (kind, q) => `${kind}_TUPLUS_${slug(q.service)}_${slug(q.client || 'cliente')}_${q.date.split('/').reverse().join('-')}.pdf`;

  /* 1. Resumen de la cotización: todo el detalle del proyecto. */
  async function summary(q) {
    const d = await createDocument(q, { title: 'RESUMEN DE COTIZACIÓN', number: `COT-${stamp(q)}` });
    d.cards(clientCard(q), { title: 'Proyecto', rows: [
      ['Tipo', q.service], ['Nivel', q.plan], ['Entrega', q.delivery],
      ['Prioridad', q.rush ? `${q.rush} (plazo habitual: ${q.normalDelivery})` : 'Plazo habitual'],
      ['Moneda', q.currency], ['IGV', q.tax ? 'Incluido' : 'No incluido']] });

    d.section('Alcance del proyecto');
    d.paragraph(q.scope, { bold: true });
    d.bullets(q.specs);
    if (q.note) d.paragraph(q.note, { color: muted });

    d.section('Incluido en la base');
    d.bullets(brand.included, 3, 8.5);

    d.section('Fases del proyecto', 45);
    d.table([{ label: 'Fase', width: 62 }, { label: 'Qué incluye', width: 120 }], brand.phases.map(([name, detail], i) => [`0${i + 1}  ${name}`, detail]));
    if (q.message) { d.section('Tu mensaje'); d.paragraph(q.message, { after: 5 }); }

    // La inversión empieza en hoja propia para leer precios y condiciones juntos.
    d.newPage();
    d.section('Detalle de la inversión', 30);
    d.table([{ label: 'Concepto', width: 142 }, { label: 'Importe', width: 40, align: 'right' }],
      q.lines.map(l => [[l.label, [l.qty > 1 ? `${l.qty} x ${l.unit}` : '', l.detail].filter(Boolean).join(' · ')], l.amount]));
    d.totals('TOTAL ESTIMADO', recurringAside(q));
    pendingTable(d, q);

    d.section('Condiciones y próximos pasos', 30);
    d.bullets(brand.conditions);
    d.paragraph(brand.next, { bold: true });
    if (q.rate) d.paragraph(q.rate, { color: muted, size: 8 });
    return d.finish(fileName('Cotizacion', q));
  }

  const recurringAside = q => ({ title: 'Costos recurrentes', items: q.recurring.map(r => `${r.label}: ${r.text}`), notes: [
    ...(q.support ? ['El primer mes de soporte está incluido en el total; los meses siguientes son recurrentes.'] : []),
    ...(q.hosting ? ['El hosting y dominio anual se cobra aparte del total.'] : [])] });
  function pendingTable(d, q) {
    if (!q.pendingRows.length) return;
    d.section('Por confirmar · no incluido en el total', 30);
    d.table([{ label: 'Adicional', width: 112 }, { label: 'Referencia', width: 70, align: 'right' }], q.pendingRows);
  }

  /* 2. Proforma (botón Boleta/Factura), pensada para una hoja. No es un comprobante de pago: ese lo emite SUNAT. */
  async function proforma(q) {
    const d = await createDocument(q, { title: 'PROFORMA', number: `PRO-${stamp(q)}`,
      note: 'Documento referencial. No es boleta ni factura y no tiene validez como comprobante de pago ante SUNAT.' });
    d.cards(clientCard(q), { title: 'Datos del servicio', rows: [
      ['Servicio', q.service], ['Nivel', q.plan], ['Entrega', q.delivery], ['Moneda', q.currency], ['IGV', q.tax ? 'Incluido (18 %)' : 'No incluido']] });

    d.section('Detalle', 30);
    d.table([{ label: 'Descripción', width: 98 }, { label: 'Cant.', width: 16, align: 'right' }, { label: 'P. unitario', width: 34, align: 'right' }, { label: 'Importe', width: 34, align: 'right' }],
      q.lines.map(l => [[l.label, l.detail], String(l.qty), l.unit, l.amount]));
    d.totals('TOTAL', recurringAside(q));
    pendingTable(d, q);

    d.section('Condiciones', 26);
    d.bullets(brand.conditions, 2, 8.2);
    d.paragraph('La boleta o factura se emite al confirmar el servicio y el pago.', { bold: true, size: 8.5 });
    if (q.rate) d.paragraph(q.rate, { color: muted, size: 7.8 });
    return d.finish(fileName('Proforma', q));
  }

  async function download(q) {
    const { doc, fileName: name } = await summary(q);
    doc.save(name);
    return name;
  }
  window.TuplusQuotePdf = { download, summary, proforma, loadPdfLibrary };
})();
