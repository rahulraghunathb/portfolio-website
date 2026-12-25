/* The guide's face: a small glass ball with moving light inside. `level` makes it livelier while it speaks. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform float time, level;
in vec2 p;
out vec4 color;
void main() {
  float r = length(p);
  float edge = 1. - smoothstep(.95, .985, r);
  if (edge <= 0.) { color = vec4(0); return; }
  float z = sqrt(max(0., 1. - r * r));
  vec2 q = p / (.55 + z * .75);
  float t = time * .55;
  for (int i = 1; i < 5; i++) {
    float n = float(i);
    q += (.34 + level * .16) / n * sin(n * 1.9 * q.yx + vec2(t * 1.1, -t * .9) + n * 1.7);
  }
  float a = .5 + .5 * sin(q.x * 2.3 + t);
  float b = .5 + .5 * sin(q.y * 2.6 - t * 1.3 + 1.2);
  float vein = pow(1. - abs(sin(q.x * 1.6 + q.y * 1.9 + t * .7)), 5.);
  vec3 c = mix(vec3(.03, .02, .08), vec3(1., .36, .06), smoothstep(.25, .95, a));
  c = mix(c, vec3(.36, .2, .95), smoothstep(.5, 1., b) * .72);
  c = mix(c, vec3(.1, .42, 1.), smoothstep(.62, 1., 1. - a) * smoothstep(.3, .9, b) * .7);
  c += vec3(1., .74, .46) * vein * (.55 + level * .8);
  c *= .45 + .75 * z;
  float rim = pow(1. - z, 2.6);
  c += mix(vec3(1., .5, .2), vec3(.55, .6, 1.), .5 + .5 * p.x) * rim * .85;
  c += vec3(1.) * pow(max(0., dot(normalize(vec3(p, z)), normalize(vec3(-.42, .62, .66)))), 34.) * .75;
  color = vec4(c * edge, edge);
}`
const VERTEX = `#version 300 es
out vec2 p;
void main() {
  p = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1);
  gl_Position = vec4(p, 0, 1);
}`

export function orb(canvas, signal, calm) {
  const face = { level: 0 }
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
  const program = gl?.createProgram()
  if (program) {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
  }
  // Without 3D graphics, the coloured circle from the style sheet stays.
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.classList.add('plain')
    return face
  }
  gl.useProgram(program)
  const time = gl.getUniformLocation(program, 'time'),
    level = gl.getUniformLocation(program, 'level')
  let shown = 0,
    clock = 6,
    last = 0,
    frame = 0
  function paint() {
    gl.uniform1f(time, clock)
    gl.uniform1f(level, shown)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  function turn(now) {
    frame = requestAnimationFrame(turn)
    if (now - last < 30) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    shown += (face.level * (0.65 + 0.35 * Math.sin(now / 90) * Math.sin(now / 143)) - shown) * 0.25
    clock += dt * (1 + shown * 2.2)
    paint()
  }
  paint()
  if (!calm) frame = requestAnimationFrame(turn)
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true })
  return face
}
