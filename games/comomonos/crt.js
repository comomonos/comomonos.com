// Sample the centres of SDL's integer-scaled pixels, even at fractional
// browser zoom. Keep the beam straight so the software cursor stays accurate.
const vertex = `
attribute vec2 point;
varying vec2 uv;
void main() {
  gl_Position = vec4(point, 0., 1.);
  uv = vec2(.5 + .5 * point.x, .5 - .5 * point.y);
}`;

const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D frame;
uniform vec2 source, origin;
uniform float scale, density;
uniform float lines, mask, glow, vignette;
const vec2 size = vec2(320., 200.);

vec3 samplePixel(vec2 p) {
  vec2 texel = clamp(p, vec2(0.), size - 1.) + .5;
  return texture2D(frame, (origin + scale * texel) / source).rgb;
}

void main() {
  vec2 pixel = uv * size;
  vec2 p = floor(pixel);
  vec2 d = fract(pixel) - .5;
  vec3 c = samplePixel(p);

  // Phosphors light their neighbours, especially along a horizontal line.
  vec3 h = samplePixel(p + vec2(1.,0.)) + samplePixel(p - vec2(1.,0.));
  vec3 v = samplePixel(p + vec2(0.,1.)) + samplePixel(p - vec2(0.,1.));
  vec3 halo = .32 * h + .18 * v;
  c = mix(c, halo, .18 * glow) + .32 * glow * halo * halo;

  // Fade fine detail before the display runs out of pixels to resolve it.
  float beam = .5 - .5 * cos(6.283185 * d.y);
  float bright = dot(c, vec3(.299, .587, .114));
  c *= 1. + lines * smoothstep(1.5, 3.5, density) * (.33 - beam * (1. - .35 * bright));
  float stripe = mod(floor(gl_FragCoord.x), 3.);
  vec3 phosphor = 1. - step(.5, abs(stripe - vec3(0., 1., 2.)));
  c *= 1. + (phosphor - .3333) * mask * smoothstep(1.5, 3., density) * .75;

  vec2 corner = uv * 2. - 1.;
  float falloff = .5 * dot(corner, corner);
  c *= 1. - .85 * vignette * falloff * falloff;
  gl_FragColor = vec4(c, 1.);
}`;

export function crt(output) {
  const gl = output.getContext('webgl', {alpha:false, antialias:false, depth:false});
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const position = gl.getAttribLocation(program,'point');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 3,-1, -1,3]),gl.STATIC_DRAW);
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  gl.enableVertexAttribArray(position);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for (const p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER]) gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
  for (const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  const uniform = key => gl.getUniformLocation(program,key);
  return {
    tune(settings) {
      for (const key of ['lines','mask','glow','vignette']) gl.uniform1f(uniform(key),settings[key] / 100);
    },
    resize(source,scale,x,y) {
      gl.viewport(0,0,output.width,output.height);
      gl.uniform2f(uniform('source'),source.width,source.height);
      gl.uniform2f(uniform('origin'),x,y);
      gl.uniform1f(uniform('scale'),scale);
      gl.uniform1f(uniform('density'),output.height/200);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,source.width,source.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    },
    draw(source) {
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
}
