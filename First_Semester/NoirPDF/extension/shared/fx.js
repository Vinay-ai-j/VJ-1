// NoirPDF Local Optical FX & Motion Engine
// 100% local ES module, strict MV3 CSP compliant, zero remote assets.

const REDUCED_MOTION_QUERY =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

export const prefersReducedMotion = () => !!(REDUCED_MOTION_QUERY && REDUCED_MOTION_QUERY.matches);

export const THEME_OPTICS = {
  oled:     { rgb: [16, 185, 129],  hex: '#10B981', hi: '#34D399' },
  obsidian: { rgb: [96, 165, 250],  hex: '#60A5FA', hi: '#93C5FD' },
  slate:    { rgb: [56, 189, 248],  hex: '#38BDF8', hi: '#7DD3FC' },
  amber:    { rgb: [245, 158, 11],  hex: '#F59E0B', hi: '#FBBF24' },
  contrast: { rgb: [250, 204, 21],  hex: '#FACC15', hi: '#FDE047' }
};

export function getThemeOptic(themeId) {
  return THEME_OPTICS[themeId] || THEME_OPTICS.oled;
}

/* ─────────────────────────────────────────────────────────────
   1. Dropzone Refractive Eclipse Optical Field (WebGL2 + 2D fallback)
   ───────────────────────────────────────────────────────────── */

const VERT_SRC = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerEnergy;
uniform float uDragEnergy;
uniform vec3 uAccent;
uniform vec4 uRipples[8];
uniform int uRippleCount;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 frag = uv * uRes;
  vec2 center = uRes * 0.5;
  float minDim = max(min(uRes.x, uRes.y), 1.0);

  // Subtle refractive wave displacement from expanding click/drag ripples
  vec2 rippleGrad = vec2(0.0);
  float rippleGlint = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= uRippleCount) break;
    vec4 rp = uRipples[i];
    vec2 dv = frag - rp.xy;
    float r = length(dv);
    float front = rp.z * 380.0;
    float s = r - front;
    float w = 52.0;
    float env = exp(-(s * s) / (w * w)) * exp(-rp.z * 1.45) * rp.w;
    env *= smoothstep(0.0, 0.06, rp.z);
    if (env > 0.001) {
      float wave = cos(s * 0.095) * env;
      vec2 dir = dv / max(r, 1.0);
      rippleGrad += dir * wave * 18.0;
      rippleGlint += max(0.0, wave) * 0.34;
    }
  }

  vec2 p = (frag - center + rippleGrad) / minDim;

  // Optical caustic horizon waves (quiet obsidian + lunar silver-slate + theme accent)
  float t = uTime * 0.28;
  float w1 = sin(p.x * 2.6 + t + cos(p.y * 2.1 - t * 0.7) * 0.85);
  float w2 = cos(p.y * 3.1 - t * 0.8 + sin(p.x * 2.2 + t * 0.5) * 0.75);
  float caustic = pow(clamp(0.5 + 0.5 * (w1 * 0.55 + w2 * 0.45), 0.0, 1.0), 3.4);

  // Lunar eclipse crescent halo framing the center aperture
  float radial = length(p * vec2(0.86, 1.08));
  float horizonRing = exp(-pow((radial - 0.46) * 3.4, 2.0));
  float innerVoid = smoothstep(0.05, 0.58, radial);

  // Pointer optical lens & fluid wake with crisp caustic rim glint
  vec2 ptrDv = frag - uPointer;
  float ptrDist = length(ptrDv) / minDim;
  float ptrLens = exp(-ptrDist * ptrDist * 22.0) * (0.28 + 0.72 * uPointerEnergy);
  float ptrRing = exp(-pow((ptrDist - 0.11) * 26.0, 2.0)) * uPointerEnergy * 0.38;
  float ptrRimGlint = exp(-pow((ptrDist - 0.095) * 48.0, 2.0)) * uPointerEnergy * 0.24;

  // RGB chromatic dispersion along expanding shockwave rings and pointer lens rim
  vec2 disp = rippleGrad * 0.38;
  vec2 pR = (frag - center + rippleGrad + disp) / minDim;
  vec2 pB = (frag - center + rippleGrad - disp) / minDim;
  float cR = pow(clamp(0.5 + 0.5 * (sin(pR.x * 2.6 + t + cos(pR.y * 2.1 - t * 0.7) * 0.85) * 0.55 + cos(pR.y * 3.1 - t * 0.8 + sin(pR.x * 2.2 + t * 0.5) * 0.75) * 0.45), 0.0, 1.0), 3.4);
  float cB = pow(clamp(0.5 + 0.5 * (sin(pB.x * 2.6 + t + cos(pB.y * 2.1 - t * 0.7) * 0.85) * 0.55 + cos(pB.y * 3.1 - t * 0.8 + sin(pB.x * 2.2 + t * 0.5) * 0.75) * 0.45), 0.0, 1.0), 3.4);
  vec3 causticDisp = vec3(cR, caustic, cB);

  // Precision Leica optical interference dot lattice with subtle R/B dispersion on shockwaves
  vec2 gridR = mod(frag + (rippleGrad + disp) * 0.45, 28.0) - 14.0;
  vec2 gridG = mod(frag + rippleGrad * 0.45, 28.0) - 14.0;
  vec2 gridB = mod(frag + (rippleGrad - disp) * 0.45, 28.0) - 14.0;
  vec3 dotMask = vec3(
    smoothstep(1.35, 0.35, length(gridR)),
    smoothstep(1.35, 0.35, length(gridG)),
    smoothstep(1.35, 0.35, length(gridB))
  );
  vec3 dotField = dotMask * (0.022 + 0.045 * caustic + 0.14 * ptrLens + 0.18 * uDragEnergy);

  // Compose restrained nocturnal palette
  vec3 base = vec3(0.0157, 0.0196, 0.0275); // #040507
  vec3 silver = vec3(0.58, 0.64, 0.74);
  vec3 col = base;

  col += mix(silver * 0.35, uAccent, 0.62) * causticDisp * (0.055 + 0.03 * innerVoid);
  col += uAccent * horizonRing * (0.065 + 0.12 * uDragEnergy);
  col += mix(silver, uAccent, 0.78) * (ptrLens * 0.11 + ptrRing * 0.14);
  col += mix(vec3(0.86, 0.91, 0.98), uAccent, 0.35) * ptrRimGlint;
  col += mix(silver * 0.8, uAccent, 0.55) * dotField;
  vec3 dispTint = vec3(1.0 + rippleGlint * 0.14, 1.0, 1.0 + rippleGlint * 0.18);
  col += mix(vec3(0.88, 0.92, 0.98), uAccent, 0.55) * rippleGlint * dispTint;

  // Micro film-grain dither to eliminate 8-bit gradient banding
  float grain = (hash21(frag + fract(uTime) * 100.0) - 0.5) / 255.0;
  col += grain;

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function createShader(gl, type, src) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function initDropzoneField(canvas, hostEl, toggleBtn = null) {
  if (!canvas || !hostEl) return null;

  let disposed = false;
  let userPaused = false;
  let rafId = 0;
  let running = false;
  let time = 0;
  let lastTs = 0;
  let width = 1;
  let height = 1;
  let dpr = 1;

  const pointer = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45, energy: 0 };
  let dragEnergy = 0;
  let dragTarget = 0;
  const ripples = []; // { x, y, age, strength }

  const getAccentRgb = () => {
    const t = document.body.getAttribute('data-theme') || 'oled';
    const [r, g, b] = getThemeOptic(t).rgb;
    return [r / 255, g / 255, b / 255];
  };

  // Try WebGL2 first; fall back cleanly to high-DPI 2D canvas if unavailable.
  let gl = null;
  let program = null;
  let uniforms = null;
  let ctx2d = null;

  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power'
    });
  } catch {
    gl = null;
  }

  if (gl) {
    const vs = createShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (vs && fs) {
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        program = null;
      }
    }
    if (program) {
      gl.useProgram(program);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      uniforms = {
        uRes: gl.getUniformLocation(program, 'uRes'),
        uTime: gl.getUniformLocation(program, 'uTime'),
        uPointer: gl.getUniformLocation(program, 'uPointer'),
        uPointerEnergy: gl.getUniformLocation(program, 'uPointerEnergy'),
        uDragEnergy: gl.getUniformLocation(program, 'uDragEnergy'),
        uAccent: gl.getUniformLocation(program, 'uAccent'),
        uRipples: gl.getUniformLocation(program, 'uRipples'),
        uRippleCount: gl.getUniformLocation(program, 'uRippleCount')
      };
    } else {
      gl = null;
    }
  }

  if (!gl) {
    ctx2d = canvas.getContext('2d', { alpha: false });
  }

  function resize() {
    const rect = hostEl.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(width * dpr);
    const ph = Math.round(height * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    if (gl) gl.viewport(0, 0, pw, ph);
    if (pointer.x === 0.5 && pointer.y === 0.45) {
      pointer.x = width * 0.5;
      pointer.y = height * 0.44;
      pointer.tx = pointer.x;
      pointer.ty = pointer.y;
    }
  }

  function spawnRipple(clientX, clientY, strength = 1) {
    if (prefersReducedMotion()) return;
    const rect = hostEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ripples.push({ x, y, age: 0, strength });
    if (ripples.length > 8) ripples.shift();
  }

  function draw2d(dt) {
    if (!ctx2d) return;
    const [r, g, b] = getAccentRgb().map((v) => Math.round(v * 255));
    ctx2d.save();
    ctx2d.scale(dpr, dpr);
    ctx2d.fillStyle = '#040507';
    ctx2d.fillRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.46;
    const rad = Math.min(width, height) * 0.52;
    const driftX = Math.sin(time * 0.42) * 32;
    const driftY = Math.cos(time * 0.34) * 20;

    const halo = ctx2d.createRadialGradient(cx + driftX, cy + driftY, 0, cx + driftX, cy + driftY, rad);
    halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(0.11 + dragEnergy * 0.1).toFixed(3)})`);
    halo.addColorStop(0.55, `rgba(148, 163, 184, 0.035)`);
    halo.addColorStop(1, 'rgba(4, 5, 7, 0)');
    ctx2d.fillStyle = halo;
    ctx2d.fillRect(0, 0, width, height);

    if (pointer.energy > 0.01) {
      const pRad = 220;
      const pGrad = ctx2d.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, pRad);
      pGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(0.14 * pointer.energy).toFixed(3)})`);
      pGrad.addColorStop(1, 'rgba(4, 5, 7, 0)');
      ctx2d.fillStyle = pGrad;
      ctx2d.fillRect(0, 0, width, height);
    }

    // Precision optical lattice
    ctx2d.fillStyle = 'rgba(226, 232, 240, 0.065)';
    const step = 28;
    for (let y = 14; y < height; y += step) {
      for (let x = 14; x < width; x += step) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy);
        const boost = dist < 180 ? (1 - dist / 180) * pointer.energy * 0.14 : 0;
        if (boost > 0.01) {
          ctx2d.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.065 + boost).toFixed(3)})`;
          ctx2d.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
          ctx2d.fillStyle = 'rgba(226, 232, 240, 0.065)';
        } else {
          ctx2d.fillRect(x - 0.5, y - 0.5, 1, 1);
        }
      }
    }

    for (const rp of ripples) {
      const radius = rp.age * 360;
      const alpha = Math.max(0, Math.exp(-rp.age * 1.5) * 0.35 * rp.strength);
      ctx2d.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx2d.lineWidth = 1.25;
      ctx2d.beginPath();
      ctx2d.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
      ctx2d.stroke();
    }
    ctx2d.restore();
    void dt;
  }

  function frame(ts) {
    if (disposed || !running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (!prefersReducedMotion()) {
      time += dt;
    }

    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 10);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 10);
    pointer.energy *= Math.pow(0.25, dt);
    dragEnergy += (dragTarget - dragEnergy) * Math.min(1, dt * 8);

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].age += dt;
      if (ripples[i].age > 2.2) ripples.splice(i, 1);
    }

    if (gl && program && uniforms) {
      const [ar, ag, ab] = getAccentRgb();
      gl.uniform2f(uniforms.uRes, width, height);
      gl.uniform1f(uniforms.uTime, time);
      gl.uniform2f(uniforms.uPointer, pointer.x, pointer.y);
      gl.uniform1f(uniforms.uPointerEnergy, pointer.energy);
      gl.uniform1f(uniforms.uDragEnergy, dragEnergy);
      gl.uniform3f(uniforms.uAccent, ar, ag, ab);
      gl.uniform1i(uniforms.uRippleCount, ripples.length);
      if (ripples.length > 0) {
        const arr = new Float32Array(8 * 4);
        for (let i = 0; i < ripples.length; i++) {
          arr[i * 4 + 0] = ripples[i].x;
          arr[i * 4 + 1] = ripples[i].y;
          arr[i * 4 + 2] = ripples[i].age;
          arr[i * 4 + 3] = ripples[i].strength;
        }
        gl.uniform4fv(uniforms.uRipples, arr);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      draw2d(dt);
    }

    if (!prefersReducedMotion()) {
      rafId = requestAnimationFrame(frame);
    }
  }

  function shouldRun() {
    return !disposed && !userPaused && !document.hidden && !document.body.classList.contains('has-document');
  }

  function renderStaticFrame() {
    if (disposed) return;
    if (gl && program && uniforms) {
      const [ar, ag, ab] = getAccentRgb();
      gl.uniform2f(uniforms.uRes, width, height);
      gl.uniform1f(uniforms.uTime, time);
      gl.uniform2f(uniforms.uPointer, pointer.x, pointer.y);
      gl.uniform1f(uniforms.uPointerEnergy, pointer.energy);
      gl.uniform1f(uniforms.uDragEnergy, dragEnergy);
      gl.uniform3f(uniforms.uAccent, ar, ag, ab);
      gl.uniform1i(uniforms.uRippleCount, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      draw2d(0);
    }
  }

  function syncRunState() {
    const active = shouldRun();
    if (active && !running) {
      running = true;
      lastTs = 0;
      resize();
      rafId = requestAnimationFrame(frame);
    } else if (!active && running) {
      running = false;
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (userPaused) renderStaticFrame();
    } else if (!active && userPaused) {
      renderStaticFrame();
    }
  }

  const onToggleMotion = () => {
    userPaused = !userPaused;
    if (toggleBtn) {
      toggleBtn.textContent = userPaused ? 'Play ambient' : 'Pause ambient';
    }
    syncRunState();
  };
  if (toggleBtn) {
    toggleBtn.addEventListener('click', onToggleMotion);
  }

  const onPointerMove = (e) => {
    const rect = hostEl.getBoundingClientRect();
    pointer.tx = e.clientX - rect.left;
    pointer.ty = e.clientY - rect.top;
    pointer.energy = 1;
  };
  const onPointerDown = (e) => {
    spawnRipple(e.clientX, e.clientY, 1.0);
  };
  const onDragEnter = (e) => {
    dragTarget = 1;
    spawnRipple(e.clientX || width * 0.5, e.clientY || height * 0.5, 1.25);
  };
  const onDragLeave = () => {
    dragTarget = 0;
  };
  const onDrop = () => {
    dragTarget = 0;
  };

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', syncRunState);
  hostEl.addEventListener('pointermove', onPointerMove, { passive: true });
  hostEl.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('dragenter', onDragEnter, { passive: true });
  window.addEventListener('dragleave', onDragLeave, { passive: true });
  window.addEventListener('drop', onDrop, { passive: true });

  const obs = new MutationObserver(() => syncRunState());
  obs.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme'] });

  resize();
  syncRunState();

  return {
    splash: spawnRipple,
    destroy() {
      disposed = true;
      running = false;
      cancelAnimationFrame(rafId);
      if (toggleBtn) toggleBtn.removeEventListener('click', onToggleMotion);
      obs.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', syncRunState);
      hostEl.removeEventListener('pointermove', onPointerMove);
      hostEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    }
  };
}

/* ─────────────────────────────────────────────────────────────
   2. Popup Hero Ambient Lunar Shimmer Canvas
   ───────────────────────────────────────────────────────────── */
export function initPopupHeroField(canvas, heroEl) {
  if (!canvas || !heroEl) return null;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;

  let rafId = 0;
  let t = 0;
  let impulse = 0;
  let hoverBoost = 0;
  let hoverTarget = 0;
  let lastTs = 0;
  let w = 1;
  let h = 1;
  let dpr = 1;

  function resize() {
    const r = heroEl.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function frame(ts) {
    if (document.hidden) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    if (!prefersReducedMotion()) t += dt;
    impulse *= Math.pow(0.08, dt);
    hoverBoost += (hoverTarget - hoverBoost) * Math.min(1, dt * 8);

    const isOn = document.body.classList.contains('is-on');
    const themeId = document.body.getAttribute('data-theme') || 'oled';
    const [r, g, b] = getThemeOptic(themeId).rgb;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (isOn || impulse > 0.02 || hoverBoost > 0.02) {
      const baseAlpha = isOn ? 0.14 + hoverBoost * 0.06 : 0.04 * hoverBoost;
      const cx = w * (0.86 - Math.sin(t * 0.7) * 0.05);
      const cy = h * (0.5 + Math.cos(t * 0.55) * 0.08);
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.72);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(baseAlpha + impulse * 0.2).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(baseAlpha * 0.25).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (impulse > 0.02) {
        const orbX = w - 42;
        const orbY = h * 0.5;
        const pulseRad = (1 - impulse) * w * 0.95;
        ctx.beginPath();
        ctx.arc(orbX, orbY, Math.max(4, pulseRad), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(impulse * 0.42).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const sweepX = w * (1 - impulse);
        const sweep = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 70, 0);
        sweep.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        sweep.addColorStop(0.5, `rgba(255, 255, 255, ${(impulse * 0.18).toFixed(3)})`);
        sweep.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = sweep;
        ctx.fillRect(0, 0, w, h);
      }
    }
    ctx.restore();

    if (!prefersReducedMotion()) {
      rafId = requestAnimationFrame(frame);
    }
  }

  heroEl.addEventListener('pointerenter', () => { hoverTarget = 1; });
  heroEl.addEventListener('pointerleave', () => { hoverTarget = 0; });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !prefersReducedMotion()) {
      lastTs = 0;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
    }
  });

  resize();
  rafId = requestAnimationFrame(frame);

  return {
    pulse() {
      impulse = 1;
      if (prefersReducedMotion()) frame(performance.now());
    },
    redraw() {
      if (prefersReducedMotion()) frame(performance.now());
    }
  };
}

/* ─────────────────────────────────────────────────────────────
   3. Magic UI Spotlight Tracking (--mx, --my)
   ───────────────────────────────────────────────────────────── */
export function initSpotlights(selector = '.fx-spotlight') {
  const els = document.querySelectorAll(selector);
  els.forEach((el) => {
    if (el.dataset.fxSpotBound) return;
    el.dataset.fxSpotBound = '1';
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    }, { passive: true });
  });
}

/* ─────────────────────────────────────────────────────────────
   4. Tactile Magnetic Micro-Displacement + Click Shockwave Ring
   ───────────────────────────────────────────────────────────── */
export function initTactileButtons(selector = '.fx-btn') {
  const els = document.querySelectorAll(selector);
  els.forEach((btn) => {
    if (btn.dataset.fxBtnBound) return;
    btn.dataset.fxBtnBound = '1';

    if (btn.classList.contains('fx-btn')) {
      btn.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion()) return;
        const rect = btn.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 4;
        const dy = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 3;
        btn.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
        btn.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
      }, { passive: true });

      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      });
    }

    btn.addEventListener('pointerdown', (e) => {
      if (prefersReducedMotion()) return;
      const rect = btn.getBoundingClientRect();
      const ring = document.createElement('span');
      ring.className = 'fx-ripple';
      ring.style.left = `${(e.clientX - rect.left).toFixed(1)}px`;
      ring.style.top = `${(e.clientY - rect.top).toFixed(1)}px`;
      btn.appendChild(ring);
      ring.addEventListener('animationend', () => ring.remove(), { once: true });
    }, { passive: true });
  });
}

/* ─────────────────────────────────────────────────────────────
   5. Sliding Glass Pill Indicator (Segmented Controls & Swatches)
   ───────────────────────────────────────────────────────────── */
export function initSlidingIndicator(containerEl, itemSelector) {
  if (!containerEl) return null;
  let pill = containerEl.querySelector(':scope > .fx-slide-pill');
  if (!pill) {
    pill = document.createElement('span');
    pill.className = 'fx-slide-pill';
    pill.setAttribute('aria-hidden', 'true');
    containerEl.prepend(pill);
  }

  let initialized = false;
  function update() {
    const items = Array.from(containerEl.querySelectorAll(itemSelector));
    const active = items.find((el) =>
      el.classList.contains('is-active') ||
      el.classList.contains('active') ||
      el.getAttribute('aria-checked') === 'true' ||
      el.getAttribute('aria-selected') === 'true'
    );
    if (!active) {
      pill.style.opacity = '0';
      return;
    }
    const x = active.offsetLeft;
    const y = active.offsetTop;
    const w = active.offsetWidth;
    const h = active.offsetHeight;
    if (w <= 0 || h <= 0) return;

    if (!initialized) {
      pill.style.transition = 'none';
      pill.style.width = `${w}px`;
      pill.style.height = `${h}px`;
      pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      pill.style.opacity = '1';
      void pill.offsetWidth;
      pill.style.transition = '';
      initialized = true;
    } else {
      pill.style.width = `${w}px`;
      pill.style.height = `${h}px`;
      pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      pill.style.opacity = '1';
    }
  }

  const mo = new MutationObserver(() => requestAnimationFrame(update));
  mo.observe(containerEl, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'aria-checked', 'aria-selected']
  });
  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => requestAnimationFrame(update));
    ro.observe(containerEl);
  }
  const sidebarEl = containerEl.closest('.sidebar');
  if (sidebarEl) {
    sidebarEl.addEventListener('transitionend', () => requestAnimationFrame(update));
  }
  window.addEventListener('resize', update, { passive: true });
  requestAnimationFrame(update);

  return { update };
}

/* ─────────────────────────────────────────────────────────────
   6. Live Range Track Progress (--pct)
   ───────────────────────────────────────────────────────────── */
export function syncRangeTrack(input) {
  if (!input) return;
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const val = Number(input.value || 0);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct)).toFixed(2)}%`);
}

export function initRangeEnhancements(root = document) {
  const ranges = Array.from(root.querySelectorAll('input[type="range"]'));
  const syncAll = () => ranges.forEach(syncRangeTrack);
  ranges.forEach((inp) => {
    if (inp.dataset.fxRangeBound) return;
    inp.dataset.fxRangeBound = '1';
    inp.addEventListener('input', () => syncRangeTrack(inp));
    inp.addEventListener('change', () => syncRangeTrack(inp));
  });
  syncAll();
  return syncAll;
}

/* ─────────────────────────────────────────────────────────────
   7. Smooth Tabular Number Ticker (Reset Readout Animation)
   ───────────────────────────────────────────────────────────── */
export function animateNumberOutput(outputEl, fromVal, toVal, suffix = '%', duration = 260) {
  if (!outputEl) return;
  const start = Number(fromVal);
  const end = Number(toVal);
  if (prefersReducedMotion() || !Number.isFinite(start) || !Number.isFinite(end) || start === end) {
    outputEl.textContent = `${end}${suffix}`;
    return;
  }
  const t0 = performance.now();
  function step(now) {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const cur = Math.round(start + (end - start) * eased);
    outputEl.textContent = `${cur}${suffix}`;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ─────────────────────────────────────────────────────────────
   8. Auto-boot for Viewer (no changes needed to viewer.js)
   ───────────────────────────────────────────────────────────── */
function bootViewerFX() {
  const dropzone = document.getElementById('dropzone');
  const dropCanvas = document.getElementById('dropzone-fx');
  const motionToggle = document.getElementById('btn-fx-motion');
  if (!dropzone && !document.getElementById('hud-toolbar')) return;

  if (dropCanvas && dropzone) {
    initDropzoneField(dropCanvas, dropzone, motionToggle);
  }

  initSpotlights('.fx-spotlight');
  initTactileButtons('.fx-btn, .hud-btn');

  const sidebarTabs = document.querySelector('.sidebar-tabs');
  if (sidebarTabs) initSlidingIndicator(sidebarTabs, '.sidebar-tab');

  const popSwatches = document.querySelector('.pop-swatches');
  if (popSwatches) initSlidingIndicator(popSwatches, '.pop-sw');

  const syncAllRanges = initRangeEnhancements(document);

  const resetBtn = document.getElementById('btn-viewer-reset');
  let preReset = null;
  resetBtn?.addEventListener('pointerdown', () => {
    preReset = {
      b: Number(document.getElementById('viewer-brightness')?.value ?? 100),
      c: Number(document.getElementById('viewer-contrast')?.value ?? 100),
      w: Number(document.getElementById('viewer-warmth')?.value ?? 0)
    };
  }, { passive: true });

  // Sync range tracks and smoothly tick readouts whenever viewer.js resets
  resetBtn?.addEventListener('click', () => {
    const snap = preReset || {
      b: parseInt(document.getElementById('viewer-brightness-val')?.textContent || '100', 10),
      c: parseInt(document.getElementById('viewer-contrast-val')?.textContent || '100', 10),
      w: parseInt(document.getElementById('viewer-warmth-val')?.textContent || '0', 10)
    };
    preReset = null;
    requestAnimationFrame(() => {
      syncAllRanges();
      animateNumberOutput(document.getElementById('viewer-brightness-val'), snap.b, 100);
      animateNumberOutput(document.getElementById('viewer-contrast-val'), snap.c, 100);
      animateNumberOutput(document.getElementById('viewer-warmth-val'), snap.w, 0);
    });
  });
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    requestAnimationFrame(syncAllRanges);
  });
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(() => requestAnimationFrame(syncAllRanges));
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootViewerFX);
  } else {
    bootViewerFX();
  }
}
