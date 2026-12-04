"use client";

import { useEffect, useRef, useState } from "react";

// Dawn light moving through the letters: a slow fbm field in white, sky cyan and sunrise gold,
// brightest near the bottom where the wordmark meets the earth's horizon.
const FRAG = `
precision mediump float;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.02 + 7.3; a *= 0.5; }
  return v;
}

void main() {
  float mask = texture2D(uMask, vUv).a;
  if (mask < 0.01) discard;
  vec2 p = vec2(vUv.x * uRes.x / uRes.y, vUv.y) * 2.2;
  float t = uTime * 0.06;
  float n = fbm(p + vec2(t, -t * 0.6) + fbm(p * 1.5 - t) * 0.9);
  float rise = smoothstep(0.15, 1.0, vUv.y);           // vUv.y grows towards the bottom edge
  vec3 white = vec3(1.0);
  vec3 sky = vec3(0.36, 0.74, 1.0);
  vec3 gold = vec3(1.0, 0.77, 0.18);
  vec3 col = mix(white, sky, clamp(rise * 0.9 + (n - 0.5) * 1.4, 0.0, 1.0));
  col = mix(col, gold, smoothstep(0.46, 0.72, n) * (0.35 + 0.65 * rise));
  float sweep = smoothstep(0.08, 0.0, abs(fract(vUv.x * 0.6 - t * 0.5) - 0.5) - 0.42);
  col = mix(col, white, sweep * 0.6);
  gl_FragColor = vec4(col * mask, mask);
}`;

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

// Draws the text into a 2D canvas so the shader can use its alpha as a mask.
// Lines wrap at the element's width the way the DOM does (word by word), one line box per row.
function drawMask(text: string, el: HTMLElement, w: number, h: number, dpr: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const cs = getComputedStyle(el);
  const size = parseFloat(cs.fontSize) * dpr;
  const lineHeight = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize)) * dpr;
  const maxWidth = el.clientWidth * dpr;
  ctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${parseFloat(cs.letterSpacing) * dpr}px`;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff";
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth && cs.whiteSpace !== "nowrap") {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  lines.push(line);
  // Baseline sits 0.365em below the middle of each line box for this display face.
  lines.forEach((l, i) => ctx.fillText(l, 0, i * lineHeight + lineHeight / 2 + size * 0.365));
  return c;
}

type ShaderTag = "p" | "h1" | "h2";

// Shader-filled display text. Decorative by default (hidden from screen readers);
// pass as="h1" for a real heading: the text stays in the DOM, only its colour goes transparent.
export function WordmarkShader({ text, className, as = "p" }: { text: string; className?: string; as?: ShaderTag }) {
  const textRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true });
    if (!gl) return;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = false;
    let disposed = false;
    const start = performance.now();

    const render = () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduced ? 12 : (performance.now() - start) / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = () => {
      render();
      if (visible && !reduced) raf = requestAnimationFrame(loop);
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawMask(text, el, canvas.width, canvas.height, dpr));
      render();
    };

    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) {
        loop();
      } else if (!reduced) {
        render();
      }
    });
    document.fonts.ready.then(() => {
      if (disposed) return;
      resize();
      setLive(true);
      ro.observe(canvas);
      io.observe(canvas);
      if (!visible && !reduced) render();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [text]);

  const Tag = as;
  return (
    <div className={`relative ${className ?? ""}`} aria-hidden={as === "p" ? true : undefined}>
      <Tag ref={textRef} className={`display ![font-family:inherit] ![font-size:inherit] ![font-weight:inherit] ![letter-spacing:inherit] ![line-height:inherit] ![margin:0] ${live ? "!text-transparent [&_*]:!text-transparent" : "![color:inherit]"}`}>{text}</Tag>
      <canvas ref={canvasRef} className="pointer-events-none absolute left-0 top-0 h-[calc(100%+0.24em)] w-full" />
    </div>
  );
}
