(() => {
  'use strict';
  const assets = {
    hand: {
      src: 'assets/prosthesis-use.jpg',
      caption: 'Hailey Dawson utiliza una mano impresa en 3D para lanzar una pelota (2015).',
      credit: 'Keith Allison',
      source: 'https://commons.wikimedia.org/wiki/File:Hailey_Dawson_first_pitch_at_Orioles_Park,_August_2015.jpg',
      license: 'CC BY-SA 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    },
    workshop: {
      src: 'assets/prosthesis-team.jpg',
      caption: 'Danny Letain con el equipo de ingeniería de Simon Fraser University (2016).',
      credit: 'Dale Northey / SFU',
      source: 'https://commons.wikimedia.org/wiki/File:Danny_Letain_et_l%27equipe_d%27ingenieur.jpg',
      license: 'CC BY 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    },
  };
  const handPreview = {
    src: 'assets/hand-preview.png',
    alt: 'Mano Raptor Reloaded con dedos articulados, palma y soporte de muñeca',
    caption: 'Referencia externa · Raptor Reloaded (e-NABLE)',
  };
  const forearmPreview = {
    src: 'assets/forearm-preview.png',
    alt: 'Encaje de antebrazo Kwawu 4.0 con un módulo distal en verde',
    caption: 'Referencia externa · Kwawu 4.0 (Jacquin Buchanan)',
  };
  const sector = [['Open Bionics · Hero Arm', 'https://openbionics.com/hero-arm/'],
    ['Ottobock · bebionic', 'https://www.ottobock.com/es-es/product/8E7----61161']];
  const slides = [
    { section:'inicio', label:'Portada', kicker:'NewLife 3D · Granada · Empresa ficticia', title:'Una mano a medida. <em>Un antebrazo de catálogo.</em>', lead:'Dos propuestas académicas para diseñar, pedir y revisar piezas con un registro digital.', diagram:handPreview },
    { section:'idea', label:'Problema', kicker:'01 · ¿Qué problema resolvemos?', title:'Adaptar una pieza. <em>Encontrar su recambio.</em>', points:['A medida: saber qué versión se revisó cuando cambia un ajuste.','En catálogo: identificar la configuración y su recambio compatible.','La persona la usa, el profesional decide el ajuste y el centro tramita el encargo.'], image:assets.hand, alt:'Hailey Dawson con una mano protésica impresa en 3D' },
    { section:'producto', label:'Comparativa', kicker:'02 · ¿Qué ofrecemos?', title:'Dos líneas, <em>dos formas de pedir.</em>', columns:[
      ['A / Mano personalizada', [['Quién encarga', 'Ortopedia o centro especializado.'], ['Qué se adapta', 'Geometría y ajuste a las medidas y necesidades de la persona.'], ['Cómo se pide', 'Encargo con medidas y revisión del CAD.'], ['Qué se cobraría', 'Diseño y prototipado.']]],
      ['B / Antebrazo de catálogo', [['Quién encarga', 'Centro de salud u hospital.'], ['Qué se adapta', 'Referencia inicial con módulos reemplazables; ajuste profesional.'], ['Cómo se pide', 'Pedido digital por referencia y cantidad.'], ['Qué se cobraría', 'Unidades y recambios.']]],
    ], note:'Propuestas académicas. El profesional cualificado seleccionaría la configuración y haría el ajuste final.' },
    { section:'demo', label:'Demo 3D', kicker:'02 · Demo en directo · Referencias externas', title:'Revisa una pieza. <em>Sustituye un módulo.</em>', demo:true },
    { section:'referencias-3d', label:'Fotografías de referencia', kicker:'02 · Referencias visuales', title:'Prótesis y órtesis <em>de referencia.</em>', gallery:true },
    { section:'proceso', label:'Proceso digital', kicker:'03 · ¿Qué aporta la digitalización?', title:'Una versión <em>o una referencia.</em>', columns:[
      ['A / Encargo personalizado', [['Medir y diseñar', 'El profesional toma medidas. El taller diseña en CAD y compara variantes con IA.'], ['Revisar y fabricar', 'Revisión en la nube e impresión 3D del prototipo.'], ['Evaluar', 'El banco IoT registra fuerza y ciclos. Si cambia el ajuste, se prueba el soporte v02.']]],
      ['B / Pedido de catálogo', [['Seleccionar y pedir', 'El profesional elige una referencia. El centro pide en el catálogo en la nube.'], ['Entregar y ajustar', 'NewLife registra el envío. El profesional realiza el ajuste final.'], ['Reponer', 'El centro pide el módulo compatible; NewLife registra el recambio.']]],
    ] },
    { section:'mercado', label:'Clientes e ingresos', kicker:'03 · Clientes y modelo de negocio', title:'¿Quién <em>pagaría y por qué?</em>', points:['Ortopedias: encargar diseño y prototipado sin tener que hacerlo todo en su taller.','Centros de salud y hospitales: pedir unidades y recambios por referencia.','La personalización ya existe. Falta saber si el registro de versiones y pedidos compensa frente al proveedor habitual.'], note:'Hipótesis de cobro: sin tarifas, demanda ni acuerdos validados.', sources:sector },
    { section:'sostenibilidad', label:'Sostenibilidad', kicker:'03 · Economía circular', title:'Fabricar a demanda. <em>Sustituir por módulos.</em>', lead:'Prototipar tras el encargo y conservar los módulos que superen la revisión. Separar los restos limpios para maquetas o reciclaje cuando proceda.', columns:[
      ['Residuos por prototipo', [['Medida', 'Gramos descartados, incluidos soportes e impresiones fallidas.']]],
      ['Energía por pieza', [['Medida', 'kWh por pieza apta, contando los intentos necesarios.']]],
    ], note:'Comparar con un proceso equivalente. No se han medido ahorros.' },
    { section:'futuro', label:'Hoja de ruta', kicker:'04 · ¿Qué necesitamos validar?', title:'Primero el piloto. <em>Después, investigar.</em>', columns:[
      ['Primera fase', [['Mano', 'Definir un caso y evaluar ajuste y resistencia en banco.'], ['Antebrazo', 'Contrastar selección, pedido y recambios con el flujo del centro.']]],
      ['Investigación posterior', [['Materiales avanzados', 'Explorar un prototipo con rigidez variable por zonas.'], ['Microelectrónica', 'Estudiar microsensores para obtener un mapa de cargas.']]],
    ], sources:[['Aksoy y Shea, 2020','https://doi.org/10.1002/adfm.202001597'],['Tee y colaboradores, 2015','https://europepmc.org/article/MED/26472906']] },
    { section:'cierre', label:'Petición a los inversores', kicker:'04 · Petición a los inversores', title:'Ayudadnos a encontrar <em>un centro colaborador.</em>', lead:'En Granada, para dar el primer paso con las dos propuestas.', points:['Definir y evaluar el primer prototipo de mano en banco, sin uso en pacientes.','Contrastar si el catálogo de antebrazo encaja en la forma de seleccionar, pedir y reponer del centro.'], callout:'¿Con qué centro empezaríais y qué nos pediríais demostrar?' },
  ];
  const deck = document.getElementById('presentation');
  const stage = document.getElementById('deck-stage');
  const picker = document.getElementById('deck-select');
  const prev = document.getElementById('deck-prev');
  const next = document.getElementById('deck-next');
  const count = document.getElementById('deck-count');
  const bar = document.getElementById('deck-bar');
  const live = document.getElementById('deck-live');
  const fullscreen = document.getElementById('deck-fullscreen');
  const exit = document.getElementById('deck-exit');
  const overview = document.getElementById('deck-overview');
  const overviewGrid = document.getElementById('overview-grid');
  const overviewTitle = document.getElementById('overview-title');
  const overviewToggle = document.getElementById('deck-overview-toggle');
  const navigation = document.getElementById('deck-navigation');
  const help = document.getElementById('deck-help');
  let index = 0;
  let opened = false;
  let overviewOpen = false;
  let returnFocus = null;
  let returnScroll = 0;
  let touchStart = null;
  let demoViewer;
  const background = [...document.querySelectorAll('body > :not(.deck):not(script)')];
  const inertState = new Map();
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
  const renderPoints = list => `<ul class="slide-points">${list.map(
    text => `<li>${escape(text)}</li>`,
  ).join('')}</ul>`;
  const renderPhoto = (photo, alt, className, sizes, lazy = false) => {
    const base = photo.src.replace(/\.jpg$/, '');
    return `<picture class="${className}">
      <source type="image/webp" srcset="${base}-640.webp 640w, ${base}-1024.webp 1024w, ${base}-1536.webp 1536w" sizes="${sizes}">
      <img src="${photo.src}" width="1536" height="1024" alt="${escape(alt)}" ${lazy ? 'loading="lazy"' : ''} decoding="async">
    </picture>`;
  };
  const photoCredit = photo => `<a href="${photo.source}" target="_blank" rel="noopener noreferrer">${escape(photo.credit)}</a> ·
    <a href="${photo.licenseUrl}" target="_blank" rel="noopener noreferrer">${escape(photo.license)}</a>`;
  const renderDiagram = (diagram, preview = false) => `<img class="concept-image" src="${diagram.src}"
    width="720" height="540" alt="${preview ? '' : escape(diagram.alt)}" ${preview ? 'loading="lazy"' : ''} decoding="async">`;
  const demoPhotoGallery = document.querySelector('#referencias-3d .demo-photo-gallery');

  // Create only lightweight slide containers at startup. Images and content are
  // rendered when a slide is first visited, rather than during page loading.
  slides.forEach((slide, i) => {
    const element = document.createElement('article');
    element.className = 'deck-slide';
    element.hidden = true;
    element.id = `slide-${i + 1}`;
    element.tabIndex = 0;
    element.setAttribute('role', 'group');
    element.setAttribute('aria-roledescription', 'diapositiva');
    element.setAttribute('aria-label', `${i + 1} de ${slides.length}: ${slide.label}`);
    stage.append(element);
    picker.add(new Option(`${String(i + 1).padStart(2, '0')} · ${slide.label}`, String(i)));
  });
  const pages = [...stage.querySelectorAll('.deck-slide')];

  function renderOverview() {
    if (overviewGrid.childElementCount) return;
    document.getElementById('overview-kicker').textContent = `NewLife 3D · ${slides.length} diapositivas`;
    const photos = { idea: assets.hand, mercado: assets.workshop };
    slides.forEach((slide, i) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const photo = photos[slide.section];
      button.type = 'button';
      button.className = 'overview-card';
      button.dataset.slideIndex = String(i);
      button.setAttribute('aria-label', `Ir a la diapositiva ${i + 1}: ${slide.label}`);
      const diagram = slide.diagram || (slide.demo && forearmPreview);
      const preview = diagram ? renderDiagram(diagram, true) : photo
        ? renderPhoto(photo, '', 'overview-picture', '(max-width: 600px) calc(100vw - 76px), (max-width: 1000px) 40vw, 360px', true)
        : `<span class="overview-symbol" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`;
      button.innerHTML = `<span class="overview-preview">${preview}</span>
        <span class="overview-card-copy"><span class="overview-number">${String(i + 1).padStart(2, '0')}</span>
        <span class="overview-label">${escape(slide.label)}</span></span>`;
      if (slide.gallery) {
        const thumbnail = demoPhotoGallery.querySelector('img').cloneNode();
        thumbnail.classList.add('concept-image');
        thumbnail.alt = '';
        button.querySelector('.overview-preview').replaceChildren(thumbnail);
      }
      button.addEventListener('click', () => show(i));
      item.append(button);
      overviewGrid.append(item);
    });
    document.getElementById('overview-credits').innerHTML = `Fotografías de referencia:
      Hailey Dawson — ${photoCredit(assets.hand)}; Danny Letain y el equipo — ${photoCredit(assets.workshop)}.
      Versiones redimensionadas y comprimidas. Son iniciativas independientes de NewLife.`;
  }

  function showOverview() {
    demoViewer?.pause();
    renderOverview();
    touchStart = null;
    overviewOpen = true;
    pages.forEach(page => { page.hidden = true; });
    overview.hidden = false;
    overview.scrollTop = 0;
    overviewGrid.querySelectorAll('button').forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    overviewToggle.setAttribute('aria-expanded', 'true');
    overviewToggle.textContent = 'Volver';
    overviewToggle.setAttribute('aria-label', 'Volver a la diapositiva actual');
    picker.disabled = true;
    navigation.hidden = true;
    help.textContent = 'Elige una diapositiva · Esc para volver';
    live.textContent = `Vista general. ${slides.length} diapositivas. Elige una para continuar.`;
    overviewTitle.focus({ preventScroll: true });
  }

  function renderSlide(i) {
    const element = pages[i];
    if (element.childElementCount) return;
    const slide = slides[i];
    // Slide titles are trusted, locally authored markup using <em> for emphasis.
    const heading = `<p class="slide-kicker">${escape(slide.kicker)}</p>
      <h2 class="slide-title" id="slide-title-${i}">${slide.title}</h2>`;
    const intro = (slide.lead ? `<p class="slide-lead">${escape(slide.lead)}</p>` : '')
      + (slide.points ? renderPoints(slide.points) : '');

    if (slide.demo) {
      element.classList.add('demo-slide');
      element.innerHTML = `${heading}<div data-hand-viewer>
        <figure class="viewer-preview"><img src="${handPreview.src}" width="720" height="540" alt="${escape(handPreview.alt)}"><figcaption>${escape(handPreview.caption)}</figcaption></figure>
        </div>`;
      const root = element.querySelector('[data-hand-viewer]');
      demoViewer = window.NewLifeHandViewer?.(root);
      if (!demoViewer) {
        root.classList.add('demo-fallback');
        root.insertAdjacentHTML('beforeend', `<figure class="viewer-preview">
          ${renderDiagram(forearmPreview)}<figcaption>${escape(forearmPreview.caption)}</figcaption></figure>
          <p class="viewer-status">Visor no disponible. Usa la imagen de cada referencia para continuar.</p>`);
      }
    } else if (slide.gallery) {
      const gallery = demoPhotoGallery.cloneNode(true);
      gallery.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
      element.innerHTML = heading;
      element.append(gallery);
    } else if (slide.image || slide.diagram) {
      const visual = slide.diagram
        ? `${renderDiagram(slide.diagram)}<figcaption>${escape(slide.diagram.caption)}</figcaption>`
        : `${renderPhoto(slide.image, slide.alt, 'slide-picture', '(max-width: 800px) calc(100vw - 72px), 650px')}
          <figcaption>${escape(slide.image.caption)} ${photoCredit(slide.image)}.
          Encuadre adaptado · Referencia externa a NewLife.</figcaption>`;
      element.innerHTML = `<div class="slide-split"><div class="slide-copy">${heading}<div class="slide-intro">${intro}</div></div>
        <figure class="slide-figure">${visual}</figure></div>`;
    } else {
      element.innerHTML = heading + intro;
      if (slide.columns) {
        element.innerHTML += `<div class="slide-grid">${slide.columns.map(
          ([title, rows]) => `<section class="slide-block"><h3>${escape(title)}</h3><dl>${rows.map(
            ([key, text]) => `<div><dt>${escape(key)}</dt><dd>${escape(text)}</dd></div>`,
          ).join('')}</dl></section>`,
        ).join('')}</div>`;
      }
    }
    if (slide.callout) element.innerHTML += `<div class="slide-callout">${escape(slide.callout)}</div>`;
    if (slide.note) element.innerHTML += `<p class="slide-note">${escape(slide.note)}</p>`;
    if (slide.sources) element.innerHTML += `<p class="slide-note slide-references">Fuentes: ${slide.sources.map(
      ([label, url]) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`,
    ).join(' · ')}.</p>`;
  }

  function show(value) {
    demoViewer?.pause();
    const fromOverview = overviewOpen;
    overviewOpen = false;
    overview.hidden = true;
    overviewToggle.setAttribute('aria-expanded', 'false');
    overviewToggle.textContent = 'Vista general';
    overviewToggle.removeAttribute('aria-label');
    picker.disabled = false;
    navigation.hidden = false;
    help.textContent = '← → para avanzar · Esc para salir';
    index = Math.max(0, Math.min(slides.length - 1, value));
    renderSlide(index);
    pages.forEach((page, i) => {
      page.hidden = i !== index;
      if (i === index) page.scrollTop = 0;
    });
    picker.value = String(index);
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    if ([prev, next].includes(document.activeElement) && document.activeElement.disabled) picker.focus();
    count.textContent = `${String(index + 1).padStart(2, '0')} / ${slides.length}`;
    bar.style.width = `${(index + 1) / slides.length * 100}%`;
    live.textContent = `Diapositiva ${index + 1} de ${slides.length}. ${slides[index].label}`;
    if (fromOverview) {
      const heading = pages[index].querySelector('h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function open(event) {
    if (opened) return;
    returnFocus = event.currentTarget;
    returnScroll = window.scrollY;
    document.dispatchEvent(new Event('presentationopen'));
    opened = true;
    deck.hidden = false;
    document.body.classList.add('presenting');
    background.forEach(element => {
      inertState.set(element, element.inert);
      element.inert = true;
    });
    const preview = event.currentTarget.hasAttribute('data-overview');
    show(preview ? index : 0);
    if (preview) showOverview();
    else exit.focus({ preventScroll: true });
  }

  async function close(section) {
    if (!opened) return;
    demoViewer?.pause();
    opened = false;
    touchStart = null;
    if (document.fullscreenElement === deck) {
      await document.exitFullscreen().catch(() => {});
    }
    deck.hidden = true;
    document.body.classList.remove('presenting');
    background.forEach(element => { element.inert = inertState.get(element); });
    inertState.clear();
    const target = section && document.getElementById(section);
    if (target) {
      target.scrollIntoView({ behavior: 'instant' });
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      }
      target.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: returnScroll, behavior: 'instant' });
      returnFocus?.focus({ preventScroll: true });
    }
  }

  exit.addEventListener('click', () => close());
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  picker.addEventListener('change', () => show(Number(picker.value)));
  overviewToggle.addEventListener('click', () => {
    if (overviewOpen) {
      show(index);
      overviewToggle.focus();
    } else showOverview();
  });
  document.getElementById('deck-source').addEventListener('click', () => close(slides[index].section));
  if (!deck.requestFullscreen) fullscreen.hidden = true;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === deck) await document.exitFullscreen();
      else await deck.requestFullscreen();
    } catch {
      live.textContent = 'Pantalla completa no disponible. Puedes seguir presentando en esta ventana.';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement === deck ? 'Reducir pantalla' : 'Pantalla completa';
  });
  document.addEventListener('keydown', event => {
    if (!opened) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (overviewOpen) {
        show(index);
        overviewToggle.focus();
      } else close();
      return;
    }
    if (event.key === 'Tab') {
      const focusables = [...deck.querySelectorAll('button:not(:disabled), select, a[href], [tabindex="0"]')]
        .filter(element => element.getClientRects().length && !element.hidden && !element.disabled);
      const first = focusables[0];
      const last = focusables.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.target.closest('[data-hand-viewer]') || event.altKey || event.ctrlKey || event.metaKey
      || event.target.matches('select, input, textarea, [contenteditable="true"]')) return;
    const key = event.key;
    if (event.target === pages[index] && event.target.scrollHeight > event.target.clientHeight + 1
      && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' '].includes(key)) return;
    if (overviewOpen) {
      const card = event.target.closest('[data-slide-index]');
      if (card && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
        event.preventDefault();
        const cards = [...overviewGrid.querySelectorAll('button')];
        const columns = getComputedStyle(overviewGrid).gridTemplateColumns.split(' ').length;
        const current = Number(card.dataset.slideIndex);
        let target = current;
        if (key === 'Home') target = 0;
        else if (key === 'End') target = cards.length - 1;
        else target += ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns })[key];
        cards[Math.max(0, Math.min(cards.length - 1, target))].focus();
      }
      return;
    }
    if (['ArrowRight', 'ArrowDown', 'PageDown', 'ArrowLeft', 'ArrowUp', 'PageUp', 'Home', 'End'].includes(key)
      || (key === ' ' && !event.target.matches('button'))) {
      event.preventDefault();
      if (key === 'Home') show(0);
      else if (key === 'End') show(slides.length - 1);
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(key)) show(index - 1);
      else show(index + 1);
    }
  });
  stage.addEventListener('touchstart', event => {
    touchStart = null;
    if (!opened || overviewOpen || event.target.closest('[data-hand-viewer]') || event.touches.length > 1) return;
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart || overviewOpen || !opened || event.target.closest('[data-hand-viewer]')) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
    touchStart = null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });

  // Reveal launch controls only after initialization has completed successfully.
  document.querySelectorAll('[data-present], [data-overview]').forEach(button => {
    button.addEventListener('click', open);
    button.hidden = false;
  });
})();
