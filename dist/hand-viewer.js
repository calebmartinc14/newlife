(() => {
  'use strict';
  const initial = { yaw: .58, tilt: -.22, zoom: 1 };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let geometry;
  let serial = 0;

  function loadGeometry() {
    geometry ??= fetch('assets/hand-model.json').then(async response => {
      if (!response.ok) throw new Error('Mesh unavailable');
      const { vertices, faces, palette } = await response.json();
      if (!vertices?.length || !faces?.length || !palette?.length) throw new Error('Mesh incomplete');
      const colors = palette.map(hex => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)));
      return { vertices, faces: faces.map(([color, ...indices]) => ({ color: colors[color], indices })) };
    }).catch(error => {
      geometry = undefined;
      throw error;
    });
    return geometry;
  }

  function createViewer(root, moveFocus = false) {
    const n = ++serial;
    const preview = root.querySelector('.viewer-preview');
    root.insertAdjacentHTML('beforeend', `<div class="viewer-interface" hidden>
      <div class="viewer-frame"><canvas width="720" height="540" tabindex="0" aria-label="Maqueta 3D de una mano a medida" aria-describedby="viewer-hint-${n} viewer-keys-${n}">Maqueta conceptual con carcasa, muñeca y dedos modulares.</canvas></div>
      <div class="viewer-toolbar">
        <div class="viewer-identity"><strong>Modelo conceptual de demostración</strong>
          <p id="viewer-hint-${n}">Arrastra para girar · Usa la rueda o pellizca para acercar</p>
          <p class="sr-only" id="viewer-keys-${n}">En el modelo: usa las flechas para girar o inclinar, más y menos para el zoom y 0 para restablecer.</p></div>
        <div class="viewer-controls" role="group" aria-label="Controles de la maqueta 3D">
          <button type="button" data-view-action="spin" aria-pressed="false">Girar automáticamente</button>
          <button type="button" data-view-action="pause">Pausar</button>
          <button type="button" data-view-action="reset">Restablecer vista</button>
        </div>
        <div class="viewer-adjust" role="group" aria-label="Ajustes de giro, inclinación y zoom">
          <button type="button" data-view-action="left" aria-label="Girar a la izquierda">←</button>
          <button type="button" data-view-action="right" aria-label="Girar a la derecha">→</button>
          <button type="button" data-view-action="up" aria-label="Inclinar hacia arriba">↑</button>
          <button type="button" data-view-action="down" aria-label="Inclinar hacia abajo">↓</button>
          <button type="button" data-view-action="out" aria-label="Alejar">−</button>
          <button type="button" data-view-action="in" aria-label="Acercar">+</button>
        </div>
      </div></div><p class="viewer-status" role="status">Cargando modelo 3D…</p>`);
    const ui = root.querySelector('.viewer-interface');
    const frame = root.querySelector('.viewer-frame');
    const canvas = frame.querySelector('canvas');
    const status = root.querySelector('.viewer-status');
    const spin = root.querySelector('[data-view-action="spin"]');
    let ctx;
    let model;
    const view = { ...initial };
    const pointers = new Map();
    let auto = false;
    let animation = 0;
    let previousTime = 0;

    function draw() {
      if (!ctx || !model || !frame.clientWidth) return;
      const pixelRatio = Math.min(devicePixelRatio || 1, 1.75);
      const width = Math.max(1, Math.round(frame.clientWidth * pixelRatio));
      const height = Math.max(1, Math.round(frame.clientHeight * pixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = Math.min(width / 4.9, height / 4.95) * view.zoom;
      const sy = Math.sin(view.yaw), cy = Math.cos(view.yaw);
      const sx = Math.sin(view.tilt), cx = Math.cos(view.tilt);
      const points = model.vertices.map(([x, y, z]) => {
        const depth = -x * sy + z * cy;
        return [x * cy + z * sy, y * cx - depth * sx, y * sx + depth * cx];
      });
      const visible = [];
      for (const { color, indices } of model.faces) {
        const a = points[indices[0]], b = points[indices[1]], c = points[indices[2]];
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        const nz = ux * vy - uy * vx;
        if (nz <= 0) continue;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz;
        const light = .62 + .38 * Math.max(0, (-.48 * nx + .56 * ny + .66 * nz) / Math.hypot(nx, ny, nz));
        const depth = indices.reduce((sum, i) => sum + points[i][2], 0) / indices.length;
        visible.push({ indices, light, color, depth });
      }
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = .8 * pixelRatio;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0d293766';
      for (const { indices, light, color } of visible.sort((a, b) => a.depth - b.depth)) {
        ctx.beginPath();
        for (const i of indices) ctx.lineTo(width / 2 + points[i][0] * scale, height / 2 - points[i][1] * scale);
        ctx.closePath();
        ctx.fillStyle = `rgb(${color.map(channel => Math.round(channel * light)).join(',')})`;
        ctx.fill();
        ctx.stroke();
      }
    }

    function tick(time) {
      if (!auto) return;
      if (document.hidden || !canvas.getClientRects().length) { pause(); return; }
      if (previousTime) view.yaw += Math.min(time - previousTime, 50) * .00055;
      previousTime = time;
      draw();
      animation = requestAnimationFrame(tick);
    }

    function pause() {
      auto = false;
      cancelAnimationFrame(animation);
      previousTime = 0;
      spin.setAttribute('aria-pressed', 'false');
    }

    function action(name) {
      if (name === 'spin') {
        if (auto) { pause(); return; }
        auto = true;
        spin.setAttribute('aria-pressed', 'true');
        animation = requestAnimationFrame(tick);
        return;
      }
      pause();
      if (name === 'reset') Object.assign(view, initial);
      if (name === 'left') view.yaw -= .24;
      if (name === 'right') view.yaw += .24;
      if (name === 'up') view.tilt = clamp(view.tilt - .18, -1.35, 1.35);
      if (name === 'down') view.tilt = clamp(view.tilt + .18, -1.35, 1.35);
      if (name === 'in') view.zoom = clamp(view.zoom * 1.15, .65, 3.2);
      if (name === 'out') view.zoom = clamp(view.zoom / 1.15, .65, 3.2);
      draw();
    }

    const clearPointer = event => pointers.delete(event.pointerId);
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || pointers.size >= 2) return;
      pause();
      canvas.focus({ preventScroll: true });
      pointers.set(event.pointerId, [event.clientX, event.clientY]);
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      const old = pointers.get(event.pointerId);
      if (!old) return;
      const point = [event.clientX, event.clientY];
      if (pointers.size === 2) {
        const [, other] = [...pointers].find(([id]) => id !== event.pointerId);
        const before = Math.hypot(old[0] - other[0], old[1] - other[1]);
        const after = Math.hypot(point[0] - other[0], point[1] - other[1]);
        if (before > 2) view.zoom = clamp(view.zoom * after / before, .65, 3.2);
      } else {
        view.yaw += (point[0] - old[0]) * .012;
        view.tilt = clamp(view.tilt + (point[1] - old[1]) * .012, -1.35, 1.35);
      }
      pointers.set(event.pointerId, point);
      draw();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, clearPointer);
    canvas.addEventListener('wheel', event => {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      pause();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 180 : 1);
      view.zoom = clamp(view.zoom * Math.exp(-delta * .002), .65, 3.2);
      draw();
    }, { passive: false });
    canvas.addEventListener('keydown', event => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const name = { ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down', '+':'in', '=':'in', '-':'out', '0':'reset' }[event.key];
      if (!name) return;
      event.preventDefault();
      action(name);
    });
    ui.addEventListener('click', event => {
      const name = event.target.closest('[data-view-action]')?.dataset.viewAction;
      if (name) action(name);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

    const ready = (async () => {
      try {
        ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        model = await loadGeometry();
        ui.hidden = false;
        draw();
        preview.hidden = true;
        if ('ResizeObserver' in window) new ResizeObserver(draw).observe(frame);
        else window.addEventListener('resize', draw);
        status.textContent = 'Modelo 3D disponible.';
        status.classList.add('sr-only');
        if (moveFocus) canvas.focus({ preventScroll: true });
        return true;
      } catch {
        ui.hidden = true;
        preview.hidden = false;
        status.textContent = 'El visor 3D no está disponible. Usa la imagen para continuar.';
        return false;
      }
    })();
    return { pause, ready };
  }

  window.NewLifeHandViewer = createViewer;
  document.querySelectorAll('[data-hand-viewer] .viewer-load').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      button.setAttribute('aria-disabled', 'true');
      if (button.dataset.loading) return;
      button.dataset.loading = 'true';
      const viewer = createViewer(button.closest('[data-hand-viewer]'), true);
      if (!(await viewer.ready)) {
        const status = button.parentElement.querySelector('.viewer-status');
        status.tabIndex = -1;
        status.focus({ preventScroll: true });
      }
      button.hidden = true;
      document.addEventListener('presentationopen', viewer.pause);
    });
  });
})();
