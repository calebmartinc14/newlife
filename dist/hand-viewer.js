(() => {
  'use strict';
  const models = {
    hand: {
      label: 'Mano a medida', reference: 'Raptor Reloaded · e-NABLE',
      alt: 'Mano Raptor Reloaded con dedos articulados, palma y soporte de muñeca',
      initial: { yaw: -.45, tilt: .21, zoom: 1 },
      steps: [
        ['v01 · Montada', 'La palma, los dedos y el soporte de muñeca forman el conjunto.'],
        ['Separar soporte', 'Separa el soporte de muñeca para mostrar la pieza que se revisaría.'],
        ['v02 · Más holgura', 'Solo se ensancha el soporte. La palma y los dedos conservan su forma.'],
      ],
    },
    forearm: {
      label: 'Antebrazo AF-01', reference: 'Kwawu 4.0 · Jacquin Buchanan',
      alt: 'Dos módulos del encaje de antebrazo Kwawu 4.0 unidos, con el extremo distal en verde',
      initial: { yaw: .56, tilt: -.35, zoom: 1 },
      steps: [
        ['AF-01 · Montado', 'AF-01 es la referencia ficticia del conjunto de dos módulos.'],
        ['Separar módulo', 'El módulo distal se desliza para dejar visible la unión.'],
        ['Colocar recambio', 'El recambio se muestra en ámbar: conserva la geometría y la referencia.'],
      ],
    },
  };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const geometry = new Map();
  let serial = 0;

  function loadGeometry(name) {
    if (!geometry.has(name)) {
      geometry.set(name, fetch(`assets/${name}-model.json`).then(async response => {
        if (!response.ok) throw new Error('Mesh unavailable');
        const parts = await response.json();
        if (!Array.isArray(parts) || !parts.length || parts.some(part =>
          !part.attributes?.length || !part.indices?.length || !/^#[\da-f]{6}$/i.test(part.color))) {
          throw new Error('Mesh incomplete');
        }
        return parts;
      }).catch(error => {
        geometry.delete(name);
        throw error;
      }));
    }
    return geometry.get(name);
  }

  function createRenderer(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) throw new Error('WebGL unavailable');
    const program = gl.createProgram();
    const sources = [
      [gl.VERTEX_SHADER, `
        attribute vec3 position;
        attribute vec3 normal;
        uniform vec2 yaw, tilt, roll, scale;
        uniform float offset, center, relief, hand;
        varying vec3 surfaceNormal;

        vec3 orient(vec3 p) {
          vec3 q = vec3(yaw.x * p.x + yaw.y * p.z, p.y, yaw.x * p.z - yaw.y * p.x);
          q = vec3(q.x, tilt.x * q.y - tilt.y * q.z, tilt.y * q.y + tilt.x * q.z);
          return vec3(roll.x * q.x - roll.y * q.y, roll.y * q.x + roll.x * q.y, q.z);
        }
        void main() {
          vec3 p = position;
          // Widen the back of the cuff while preserving the wrist mounting area.
          float blend = smoothstep(.47, 1.65, -p.y);
          p.x *= 1.0 + relief * blend;
          p.y += offset - center;
          p.z -= offset * hand * .30;
          vec3 q = orient(p);
          float perspective = 1.0 - q.z * .065;
          gl_Position = vec4(q.xy * scale, -.24 * q.z, perspective);
          surfaceNormal = orient(normal);
        }`],
      [gl.FRAGMENT_SHADER, `
        precision mediump float;
        uniform vec3 color;
        varying vec3 surfaceNormal;
        void main() {
          vec3 n = normalize(surfaceNormal);
          vec3 key = normalize(vec3(-.48, .64, .79));
          vec3 edge = normalize(vec3(.8, -.3, -.35));
          float diffuse = max(dot(n, key), 0.0);
          float rim = max(dot(n, edge), 0.0);
          float glint = pow(max(dot(n, normalize(key + vec3(0, 0, 1))), 0.0), 26.0);
          gl_FragColor = vec4(color * (.44 + .55 * diffuse + .22 * rim) + .09 * glint, 1.0);
        }`],
    ];
    for (const [type, source] of sources) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Shader unavailable');
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Program unavailable');
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);

    const position = gl.getAttribLocation(program, 'position');
    const normal = gl.getAttribLocation(program, 'normal');
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(normal);
    const uniform = Object.fromEntries(
      ['yaw', 'tilt', 'roll', 'scale', 'offset', 'center', 'relief', 'hand', 'color'].map(
        name => [name, gl.getUniformLocation(program, name)],
      ),
    );
    const upload = (target, values) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, values, gl.STATIC_DRAW);
      return buffer;
    };
    const meshes = new Map();

    return {
      load(name, parts) {
        if (meshes.has(name)) return;
        meshes.set(name, parts.map(({ attributes, indices, color, movable, revisable }) => ({
          vertices: upload(gl.ARRAY_BUFFER, new Float32Array(attributes)),
          elements: upload(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices)),
          count: indices.length,
          color: [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255),
          movable,
          revisable,
        })));
      },
      draw(name, view, change) {
        const { width, height } = canvas;
        const hand = name === 'hand';
        const scale = Math.min(width / 3.7, height / 4.65) * view.zoom;
        const separation = change.separation * (hand ? -.75 : .75);
        const roll = hand ? .45 : .64;
        gl.viewport(0, 0, width, height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform2f(uniform.scale, 2 * scale / width, 2 * scale / height);
        gl.uniform2f(uniform.yaw, Math.cos(view.yaw), Math.sin(view.yaw));
        gl.uniform2f(uniform.tilt, Math.cos(view.tilt), Math.sin(view.tilt));
        gl.uniform2f(uniform.roll, Math.cos(roll), Math.sin(roll));
        gl.uniform1f(uniform.hand, Number(hand));
        gl.uniform1f(uniform.center, separation / 2);
        for (const part of meshes.get(name)) {
          const progress = part.revisable ? change.revision : 0;
          const accent = hand ? [.31, .75, .70] : [.96, .67, .30];
          gl.uniform3fv(uniform.color, part.color.map((v, i) => v + (accent[i] - v) * progress));
          gl.uniform1f(uniform.relief, hand ? progress * .29 : 0);
          gl.uniform1f(uniform.offset, part.movable ? separation : 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, part.vertices);
          gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
          gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.elements);
          gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
        }
      },
    };
  }

  function createViewer(root, moveFocus = false) {
    const n = ++serial;
    const preview = root.querySelector('.viewer-preview');
    preview.insertAdjacentHTML('beforebegin', `<div class="viewer-models viewer-buttons" role="group" aria-label="Elegir referencia 3D">
      <button type="button" data-model="hand" aria-pressed="true">A · Mano a medida</button>
      <button type="button" data-model="forearm" aria-pressed="false">B · Antebrazo AF-01</button>
    </div>`);
    root.insertAdjacentHTML('beforeend', `<div class="viewer-interface" hidden>
      <div class="viewer-frame"><canvas width="720" height="540" tabindex="0" aria-describedby="viewer-hint-${n} viewer-keys-${n}">Vista interactiva de la referencia seleccionada.</canvas>
        <span class="viewer-stage-label" aria-hidden="true"></span>
      </div>
      <div class="viewer-workflow">
        <div class="viewer-steps viewer-buttons" role="group" aria-label="Pasos de la demostración">${[0, 1, 2].map(
          i => `<button type="button" data-step="${i}" aria-pressed="${i === 0}"></button>`,
        ).join('')}</div>
        <p class="viewer-explanation" aria-live="polite"></p>
      </div>
      <div class="viewer-toolbar">
        <div class="viewer-identity">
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
    const modelButtons = [...root.querySelectorAll('[data-model]')];
    const stepButtons = [...ui.querySelectorAll('[data-step]')];
    const stageLabel = ui.querySelector('.viewer-stage-label');
    const explanation = ui.querySelector('.viewer-explanation');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer;
    let name = 'hand';
    let loaded = false;
    let request = 0;
    const view = { ...models.hand.initial };
    let change = { separation: 0, revision: 0 };
    let transition;
    const pointers = new Map();
    let auto = false;
    let animation = 0;
    let previousTime = 0;

    function draw() {
      if (!loaded || !frame.clientWidth) return;
      const pixelRatio = Math.min(devicePixelRatio || 1, 1.75);
      const width = Math.max(1, Math.round(frame.clientWidth * pixelRatio));
      const height = Math.max(1, Math.round(frame.clientHeight * pixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      renderer.draw(name, view, change);
    }

    function tick(time) {
      animation = 0;
      if (document.hidden || !canvas.getClientRects().length) { pause(); return; }
      if (auto && previousTime) view.yaw += Math.min(time - previousTime, 50) * .00055;
      previousTime = time;
      if (transition) {
        const { from, to, start } = transition;
        const progress = clamp((time - start) / 380, 0, 1);
        const eased = progress * progress * (3 - 2 * progress);
        change = {
          separation: from.separation + (to.separation - from.separation) * eased,
          revision: from.revision + (to.revision - from.revision) * eased,
        };
        if (progress === 1) transition = undefined;
      }
      draw();
      if (auto || transition) animation = requestAnimationFrame(tick);
    }

    function stopSpin() {
      auto = false;
      previousTime = 0;
      spin.setAttribute('aria-pressed', 'false');
    }

    function pause() {
      stopSpin();
      cancelAnimationFrame(animation);
      animation = 0;
      if (transition) change = transition.to;
      transition = undefined;
      draw();
    }

    function step(index, animate = true) {
      stopSpin();
      const current = models[name];
      stepButtons.forEach((button, i) => {
        button.textContent = current.steps[i][0];
        button.setAttribute('aria-pressed', String(index === i));
      });
      stageLabel.textContent = `${current.reference} / ${current.steps[index][0]}`;
      explanation.textContent = current.steps[index][1];
      const target = { separation: Number(index === 1), revision: Number(index === 2) };
      if (animate && !reducedMotion.matches) {
        transition = { from: change, to: target, start: performance.now() };
        animation ||= requestAnimationFrame(tick);
      } else {
        transition = undefined;
        change = target;
        draw();
      }
    }

    function action(command) {
      if (command === 'spin') {
        if (auto) { stopSpin(); return; }
        auto = true;
        spin.setAttribute('aria-pressed', 'true');
        animation ||= requestAnimationFrame(tick);
        return;
      }
      stopSpin();
      if (command === 'reset') Object.assign(view, models[name].initial);
      if (command === 'left') view.yaw -= .24;
      if (command === 'right') view.yaw += .24;
      if (command === 'up') view.tilt = clamp(view.tilt - .18, -1.35, 1.35);
      if (command === 'down') view.tilt = clamp(view.tilt + .18, -1.35, 1.35);
      if (command === 'in') view.zoom = clamp(view.zoom * 1.15, .65, 3.2);
      if (command === 'out') view.zoom = clamp(view.zoom / 1.15, .65, 3.2);
      draw();
    }

    const clearPointer = event => pointers.delete(event.pointerId);
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || pointers.size >= 2) return;
      stopSpin();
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
      stopSpin();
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
      const index = event.target.closest('[data-step]')?.dataset.step;
      if (index !== undefined) step(Number(index));
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

    function fallback() {
      loaded = false;
      pause();
      ui.hidden = true;
      preview.hidden = false;
      status.classList.remove('sr-only');
      status.textContent = 'El visor 3D no está disponible. Usa la imagen para continuar.';
    }

    async function selectModel(selected, focus = false) {
      const id = ++request;
      loaded = false;
      pause();
      name = selected;
      const current = models[name];
      modelButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.model === name)));
      const image = preview.querySelector('img');
      image.src = `assets/${name}-preview.png`;
      image.alt = current.alt;
      preview.querySelector('figcaption').textContent = `Referencia externa · ${current.reference}`;
      canvas.dataset.model = name;
      canvas.setAttribute('aria-label', `Modelo 3D: ${current.label}`);
      ui.hidden = true;
      preview.hidden = false;
      status.classList.remove('sr-only');
      status.textContent = 'Cargando modelo 3D…';
      try {
        renderer ??= createRenderer(canvas);
        const parts = await loadGeometry(selected);
        if (id !== request) return false;
        renderer.load(name, parts);
        Object.assign(view, current.initial);
        step(0, false);
        loaded = true;
        ui.hidden = false;
        preview.hidden = true;
        draw();
        status.textContent = 'Modelo 3D disponible.';
        status.classList.add('sr-only');
        if (focus && !modelButtons.includes(document.activeElement)) canvas.focus({ preventScroll: true });
        return true;
      } catch {
        if (id === request) fallback();
        return false;
      }
    }
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      ++request;
      fallback();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      renderer = undefined;
      selectModel(name);
    });
    modelButtons.forEach(button => button.addEventListener('click', () => {
      if (button.dataset.model !== name || !loaded) selectModel(button.dataset.model);
    }));
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(frame);
    else window.addEventListener('resize', draw);
    const ready = selectModel('hand', moveFocus);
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
      if (!(await viewer.ready) && document.activeElement === button) {
        const status = button.parentElement.querySelector('.viewer-status');
        status.tabIndex = -1;
        status.focus({ preventScroll: true });
      }
      button.hidden = true;
      document.addEventListener('presentationopen', viewer.pause);
    });
  });
})();
