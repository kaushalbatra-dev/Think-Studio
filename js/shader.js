/* =========================================================
   Think Studio: WebGL "silk flow" shader
   One fragment shader, two modes:
     data-mode="light"  -> soft blue silk on white (hero)
     data-mode="dark"   -> luminous ribbons on deep navy (CTA band)
   Pauses when off-screen; renders one still frame for
   prefers-reduced-motion; falls back to the CSS background
   if WebGL is unavailable.
   ========================================================= */
(function () {
  const VERT = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;

  const FRAG = `
    precision highp float;
    uniform vec2  u_res;
    uniform float u_time;
    uniform vec2  u_mouse;   // 0..1
    uniform float u_dark;    // 0 = light, 1 = dark

    // --- noise ------------------------------------------------
    vec2 hash2(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
    }
    float noise(vec2 p) {
      const float K1 = 0.366025404;
      const float K2 = 0.211324865;
      vec2 i = floor(p + (p.x + p.y) * K1);
      vec2 a = p - i + (i.x + i.y) * K2;
      float m = step(a.y, a.x);
      vec2 o = vec2(m, 1.0 - m);
      vec2 b = a - o + K2;
      vec2 c = a - 1.0 + 2.0 * K2;
      vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
      vec3 n = h * h * h * h * vec3(dot(a, hash2(i)), dot(b, hash2(i + o)), dot(c, hash2(i + 1.0)));
      return dot(n, vec3(70.0));
    }
    float fbm(vec2 p) {
      float f = 0.0, a = 0.5;
      mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
      for (int i = 0; i < 3; i++) { f += a * noise(p); p = r * p * 2.02; a *= 0.5; }
      return f;
    }
    float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res;
      vec2 p  = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y * 0.42;
      float t = u_time * 0.035;

      vec2 m = (u_mouse - 0.5) * 0.35;

      // domain-warped flow field
      vec2 q = vec2(fbm(p * 1.1 + vec2(0.0, t)), fbm(p * 1.1 + vec2(5.2, 1.3) - t));
      vec2 r = vec2(
        fbm(p * 1.3 + 1.8 * q + vec2(1.7, 9.2) + 0.6 * t + m),
        fbm(p * 1.3 + 1.8 * q + vec2(8.3, 2.8) - 0.5 * t - m)
      );
      float f = fbm(p * 1.2 + 2.2 * r);

      // silk ribbons: contour bands of the warped field
      float bands = 0.5 + 0.5 * sin((f + 0.35 * r.x) * 7.0 + t * 5.0);
      float silk  = pow(bands, 10.0);
      float soft  = smoothstep(-0.25, 0.75, f);

      vec3 navy   = vec3(0.027, 0.122, 0.310);
      vec3 blue   = vec3(0.043, 0.239, 0.569);
      vec3 bright = vec3(0.078, 0.314, 0.824);
      vec3 sky    = vec3(0.663, 0.776, 1.000);
      vec3 violet = vec3(0.420, 0.361, 1.000);

      vec3 col;
      if (u_dark < 0.5) {
        // LIGHT: white base, pale-blue fields, deep-blue folds, faint violet
        col = vec3(1.0);
        col = mix(col, sky, soft * 0.75);
        col = mix(col, bright, smoothstep(0.35, 0.95, f + 0.25 * length(q)) * 0.75);
        col = mix(col, blue, smoothstep(0.65, 1.1, f + 0.3 * r.y) * 0.8);
        col = mix(col, violet, clamp(r.x * 0.9, 0.0, 1.0) * 0.18);
        col += silk * 0.22 * (0.4 + soft);
        // keep the left side quiet for the headline
        float mask = smoothstep(0.18, 0.78, uv.x);
        col = mix(vec3(1.0), col, mask);
      } else {
        // DARK: deep navy with luminous ribbons
        col = navy;
        col = mix(col, blue, soft * 0.9);
        col = mix(col, bright, smoothstep(0.45, 1.0, f + 0.25 * r.y) * 0.7);
        col = mix(col, violet, clamp(r.x, 0.0, 1.0) * 0.25);
        col += silk * vec3(0.45, 0.6, 1.0) * 0.35 * soft;
        // vignette for text contrast
        float v = smoothstep(1.1, 0.2, length(p * vec2(0.7, 1.2)));
        col = mix(navy * 0.8, col, 0.55 + 0.45 * v);
        col *= 0.82;
      }

      col += (grain(gl_FragCoord.xy + u_time) - 0.5) * 0.025;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('Shader compile error:', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function initCanvas(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, alpha: false });
    if (!gl) { canvas.remove(); return; }

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { canvas.remove(); return; }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uDark = gl.getUniformLocation(prog, 'u_dark');
    gl.uniform1f(uDark, canvas.dataset.mode === 'dark' ? 1 : 0);

    // render at reduced resolution: the field is soft, so this is invisible and cheap
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6;
    function resize() {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
      }
    }

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const host = canvas.parentElement;
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = 1 - (e.clientY - r.top) / r.height;
    });

    let visible = true, raf = 0;
    const start = performance.now() - Math.random() * 20000;

    function frame(now) {
      resize();
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visible && !reduceMotion) raf = requestAnimationFrame(frame);
    }

    if (reduceMotion) {
      frame(performance.now());
      window.addEventListener('resize', () => frame(performance.now()));
      return;
    }

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    }).observe(canvas);
  }

  document.querySelectorAll('canvas.shader').forEach(initCanvas);
})();
