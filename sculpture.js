(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const slices = 92, sides = 40;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const scale = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const unit = v => scale(v, 1 / (Math.sqrt(dot(v, v)) || 1));
  const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));

  function letter(center) {
    return Array.from({ length: slices }, (_, i) => {
      const t = i / (slices - 1);
      // An open arc keeps the C readable even as its cross-sections rotate.
      const opening = .83;
      const angle = opening + t * (TAU - 2 * opening);
      const a = [Math.cos(angle), Math.sin(angle), 0];
      const tangent = [-a[1], a[0], 0];
      const b = cross(tangent, a);
      const p = [center + .86 * a[0], .92 * a[1], .045 * Math.sin(TAU * t)];
      const roll = TAU * t + .45;
      const u = add(scale(a, Math.cos(roll)), scale(b, Math.sin(roll)));
      const v = cross(tangent, u);
      // Round off each exposed tip by shrinking the final cross-sections to a point.
      const edge = clamp(Math.min(t, 1 - t) / .065);
      const taper = Math.max(.002, Math.sqrt(edge * (2 - edge)));
      const width = .255 * taper;
      const height = .166 * taper;
      const ring = Array.from({ length: sides }, (_, j) => {
        const angle = j * TAU / sides;
        const c = Math.cos(angle), s = Math.sin(angle);
        const offset = add(scale(u, width * c), scale(v, height * s));
        const normal = unit(add(scale(u, c / width), scale(v, s / height)));
        return {
          offset, normal,
          offsetQuarter: cross(tangent, offset),
          normalQuarter: cross(tangent, normal),
          // The helical bands spiral with the material instead of changing the letter's outline.
          strip: .62 * Math.cos(5 * angle - 5 * TAU * t) + .28 * Math.sin(2 * angle + 2 * TAU * t),
        };
      });
      return { p, ring };
    });
  }

  const letters = [letter(-.95), letter(1.10)];
  const key = unit([-.6, .8, 1.1]);
  const fill = unit([.9, -.45, .35]);
  const reflection = unit([.45, .93, .9]);

  function draw(ctx, w, h, seconds) {
    ctx.clearRect(0, 0, w, h);
    const size = Math.min(w * .226, h * .365);
    const yaw = -.12 + .14 * Math.sin(seconds * TAU / 12);
    const pitch = .14 + .09 * Math.sin(seconds * TAU / 12 - .4);
    const tilt = -.09 + .055 * Math.sin(seconds * TAU / 12);
    const cx = Math.cos(pitch), sx = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), cz = Math.cos(tilt), sz = Math.sin(tilt);
    const rotate = ([x, y, z]) => {
      const yp = y * cx - z * sx, zp = y * sx + z * cx;
      const xp = x * cy + zp * sy;
      return [xp * cz - yp * sz, xp * sz + yp * cz, zp * cy - x * sy];
    };
    const faces = [];
    letters.forEach((mesh, index) => {
      // Each letter is a separate vortex; the phase offset staggers their highlights.
      const phase = -seconds * TAU / 6.4 + index * 1.15;
      const c = Math.cos(phase), s = Math.sin(phase);
      const twist = (v, quarter) => [v[0] * c + quarter[0] * s, v[1] * c + quarter[1] * s, v[2] * c + quarter[2] * s];
      const projected = mesh.map(({ p, ring }) => ring.map(({ offset, offsetQuarter, normal, normalQuarter, strip }) => {
        const [x, y, z] = rotate(add(p, twist(offset, offsetQuarter)));
        const k = size * 6.4 / (6.4 - z);
        return { x: w / 2 + x * k, y: h / 2 - y * k, z, normal: rotate(twist(normal, normalQuarter)), strip };
      }));
      appendFaces(projected, faces);
    });
    faces.sort((a, b) => a.depth - b.depth);
    ctx.lineWidth = .65;
    ctx.lineJoin = 'round';
    for (const { points: [a, b, c, d], color } of faces) {
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function appendFaces(projected, faces) {
    // Canvas 2D submits a path per face; a coarser mesh keeps this fallback responsive.
    const step = 2;
    for (let i = 0; i < slices - 1; i += step) {
      const row = projected[i], next = projected[Math.min(i + step, slices - 1)];
      for (let j = 0; j < sides; j += step) {
        const k = (j + step) % sides;
        const a = row[j], b = next[j], c = next[k], d = row[k];
        if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) <= 0) continue;
        const n = unit(add(a.normal, c.normal));
        const diffuse = Math.max(0, dot(n, key));
        const bounce = Math.max(0, dot(n, fill));
        const band = Math.pow(Math.max(0, dot(n, reflection)), 17);
        const rim = Math.pow(1 - clamp(n[2]), 3);
        const groove = (a.strip + c.strip) * (13 + 13 * diffuse);
        const tint = value => Math.round(clamp(value + groove, 0, 255));
        const color = `rgb(${tint(19 + 31 * diffuse + 20 * bounce + 135 * band + 37 * rim)},${tint(30 + 63 * diffuse + 32 * bounce + 144 * band + 45 * rim)},${tint(96 + 126 * diffuse + 44 * bounce + 50 * band + 76 * rim)})`;
        faces.push({ points: [a, b, c, d], depth: (a.z + b.z + c.z + d.z) / 4, color });
      }
    }
  }

  function createWebGLRenderer(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: true });
    if (!gl) return null;

    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `
      attribute vec3 center, offset, offsetQuarter, normal, normalQuarter;
      attribute vec2 detail;
      uniform float time;
      uniform vec2 projection;
      varying vec3 surface;
      varying float stripe;
      vec3 rotate(vec3 v) {
        float cycle = time * 6.2831853 / 12.0;
        float yaw = -.12 + .14 * sin(cycle);
        float pitch = .14 + .09 * sin(cycle - .4);
        float tilt = -.09 + .055 * sin(cycle);
        vec3 p = vec3(v.x, v.y * cos(pitch) - v.z * sin(pitch), v.y * sin(pitch) + v.z * cos(pitch));
        vec3 q = vec3(p.x * cos(yaw) + p.z * sin(yaw), p.y, p.z * cos(yaw) - p.x * sin(yaw));
        return vec3(q.x * cos(tilt) - q.y * sin(tilt), q.x * sin(tilt) + q.y * cos(tilt), q.z);
      }
      void main() {
        float phase = -time * 6.2831853 / 6.4 + detail.y;
        float c = cos(phase), s = sin(phase);
        vec3 p = rotate(center + c * offset + s * offsetQuarter);
        surface = rotate(c * normal + s * normalQuarter);
        stripe = detail.x;
        gl_Position = vec4(p.xy * projection, -p.z * .25, 1.0 - p.z / 6.4);
      }
    `);
    attach(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 surface;
      varying float stripe;
      void main() {
        vec3 n = normalize(surface);
        float diffuse = max(0.0, dot(n, normalize(vec3(-.6,.8,1.1))));
        float bounce = max(0.0, dot(n, normalize(vec3(.9,-.45,.35))));
        float band = pow(max(0.0, dot(n, normalize(vec3(.45,.93,.9)))), 17.0);
        float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
        vec3 blue = vec3(19,30,96) + diffuse * vec3(31,63,126) + bounce * vec3(20,32,44)
          + band * vec3(135,144,50) + rim * vec3(37,45,76) + stripe * (26.0 + 26.0 * diffuse);
        gl_FragColor = vec4(blue / 255.0, 1.0);
      }
    `);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);

    const vertices = [], indices = [];
    letters.forEach((mesh, index) => {
      const start = vertices.length / 17;
      mesh.forEach(({ p, ring }) => {
        ring.forEach(({ offset, offsetQuarter, normal, normalQuarter, strip }) => {
          vertices.push(...p, ...offset, ...offsetQuarter, ...normal, ...normalQuarter, strip, index * 1.15);
        });
      });
      for (let i = 0; i < slices - 1; i++) {
        for (let j = 0; j < sides; j++) {
          const a = start + i * sides + j;
          const d = start + i * sides + (j + 1) % sides;
          indices.push(a, d, d + sides, a, d + sides, a + sides);
        }
      }
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    ['center','offset','offsetQuarter','normal','normalQuarter','detail'].forEach((name, i) => {
      const attribute = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute, name === 'detail' ? 2 : 3, gl.FLOAT, false, 17 * 4, i * 3 * 4);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    const time = gl.getUniformLocation(program, 'time');
    const projection = gl.getUniformLocation(program, 'projection');
    return (w, h, seconds) => {
      const size = Math.min(w * .226, h * .365);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(projection, 2 * size / w, 2 * size / h);
      gl.uniform1f(time, seconds);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  window.createStartSetSculpture = function (canvas) {
    if (!canvas) return { setAnimate() {} };
    // Use a separate surface so a WebGL initialization failure can fall back to Canvas 2D.
    const surface = document.createElement('canvas');
    let renderGL;
    try { renderGL = createWebGLRenderer(surface); } catch (error) {
      console.warn('Using Canvas 2D for the sculpture:', error.message);
    }
    if (renderGL) {
      surface.className = canvas.className;
      canvas.replaceWith(surface);
      canvas = surface;
    }
    const ctx = renderGL ? null : canvas.getContext('2d');
    if (!renderGL && !ctx) return { setAnimate() {} };

    let animate = false, visible = false, width = 0, height = 0;
    let raf = null, elapsed = 0, previous = null;
    const paint = () => {
      if (!width || !height) return;
      if (renderGL) renderGL(width, height, elapsed);
      else draw(ctx, width, height, elapsed);
    };

    function sync() {
      const running = animate && visible && width > 0 && height > 0 && !document.hidden;
      if (running && raf === null) raf = requestAnimationFrame(frame);
      if (!running) {
        if (raf !== null) cancelAnimationFrame(raf);
        raf = previous = null;
      }
    }

    function frame(time) {
      // Sample at the display cadence; use time, not frame count, for the twist.
      if (previous !== null) elapsed += Math.min(.05, (time - previous) / 1000);
      previous = time;
      paint();
      raf = requestAnimationFrame(frame);
    }

    const resize = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      if (width && height) {
        const pixelRatio = window.devicePixelRatio || 1;
        const dpr = renderGL ? Math.min(2, Math.max(1.5, pixelRatio)) : Math.min(1.5, pixelRatio);
        const pixelWidth = Math.max(1, Math.round(width * dpr));
        const pixelHeight = Math.max(1, Math.round(height * dpr));
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
        if (ctx) ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
        paint();
      }
      sync();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener('visibilitychange', sync);

    return {
      setAnimate(enabled) {
        animate = enabled;
        sync();
      },
    };
  };
})();
