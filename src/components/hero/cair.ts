// Peralihan "cairan" antar dua backdrop: tepi bergelombang yang membiaskan gambar seperti kaca.
// WebGL murni tanpa pustaka. Gambar mengikuti object-cover + object-top seperti <img> di bawahnya.

const VERTEKS = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAGMEN = `
precision mediump float;
varying vec2 uv;
uniform sampler2D dari, ke;
uniform vec2 kanvas, ukuranDari, ukuranKe;
uniform float maju, zoomDari, zoomKe;

vec2 pas(vec2 t, vec2 ukuran, float zoom) {
  float c = kanvas.x / kanvas.y;
  float g = ukuran.x / ukuran.y;
  vec2 s = c > g ? vec2(1.0, g / c) : vec2(c / g, 1.0);
  vec2 z = (t - 0.5) / zoom + 0.5;
  return vec2((z.x - 0.5) * s.x + 0.5, z.y * s.y);
}

// Kanal warna digeser sedikit berbeda supaya tepinya berpendar seperti lewat kaca.
vec3 ambil(sampler2D tekstur, vec2 ukuran, float zoom, vec2 t, vec2 geser) {
  return vec3(
    texture2D(tekstur, pas(t + geser * 1.3, ukuran, zoom)).r,
    texture2D(tekstur, pas(t + geser, ukuran, zoom)).g,
    texture2D(tekstur, pas(t + geser * 0.7, ukuran, zoom)).b
  );
}

void main() {
  float kuat = sin(maju * 3.14159265);
  float tepi = mix(1.25, -0.25, maju)
    + (0.07 * sin(uv.y * 6.0 + maju * 8.0) + 0.035 * sin(uv.y * 15.0 - maju * 12.0)) * (0.4 + kuat);
  float d = uv.x - tepi;
  float pita = exp(-d * d / 0.008) * kuat;
  vec2 geser = vec2(pita * 0.11 * sign(-d), pita * 0.035 * cos(uv.y * 18.0 + maju * 10.0));
  vec3 lama = ambil(dari, ukuranDari, zoomDari, uv + vec2(maju * 0.08, 0.0), geser);
  vec3 baru = ambil(ke, ukuranKe, zoomKe, uv - vec2((1.0 - maju) * 0.08, 0.0), geser);
  vec3 warna = mix(lama, baru, smoothstep(-0.004, 0.004, d));
  warna += (exp(-d * d / 0.00008) * 0.35 + pita * 0.06) * kuat;
  gl_FragColor = vec4(warna, 1.0);
}`;

export type Cair = {
  siapkan(dari: HTMLImageElement, ke: HTMLImageElement): boolean;
  gambar(maju: number, zoomDari: number, zoomKe: number): void;
};

const tersimpan = new WeakMap<HTMLCanvasElement, Cair | null>();

/** null bila perangkat tidak mendukung WebGL; pemanggil memakai pudar biasa. */
export function cairUntuk(el: HTMLCanvasElement): Cair | null {
  if (!tersimpan.has(el)) tersimpan.set(el, buat(el));
  return tersimpan.get(el)!;
}

function buat(el: HTMLCanvasElement): Cair | null {
  const gl = el.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [jenis, sumber] of [[gl.VERTEX_SHADER, VERTEKS], [gl.FRAGMENT_SHADER, FRAGMEN]] as const) {
    const s = gl.createShader(jenis)!;
    gl.shaderSource(s, sumber);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  const u = (nama: string) => gl.getUniformLocation(program, nama);
  const tekstur = [0, 1].map((unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    return t;
  });
  gl.uniform1i(u("dari"), 0);
  gl.uniform1i(u("ke"), 1);
  const [maju, zoomDari, zoomKe] = [u("maju"), u("zoomDari"), u("zoomKe")];

  return {
    siapkan(dari, ke) {
      try {
        const rapat = Math.min(window.devicePixelRatio, 1.5);
        el.width = Math.round(el.clientWidth * rapat);
        el.height = Math.round(el.clientHeight * rapat);
        gl.viewport(0, 0, el.width, el.height);
        gl.uniform2f(u("kanvas"), el.width, el.height);
        [dari, ke].forEach((img, unit) => {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, tekstur[unit]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          gl.uniform2f(u(unit ? "ukuranKe" : "ukuranDari"), img.naturalWidth, img.naturalHeight);
        });
        return true;
      } catch {
        // Gambar lintas-domain tanpa header CORS tidak bisa dibaca WebGL; kembali ke pudar biasa.
        return false;
      }
    },
    gambar(m, zd, zk) {
      gl.uniform1f(maju, m);
      gl.uniform1f(zoomDari, zd);
      gl.uniform1f(zoomKe, zk);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
