/* =================================================================
   SURFACES: brick, stone, cracked paving and puddles, drawn in the
   shader from world position, so any wall or road can wear them
   ================================================================= */
const BLD = [], INNER = { on: false };
/* integer hashing, so the shader and the script agree on where every puddle is */
const perm = v => ((v * 34 + 1) * v) % 289, phash = (i, j) => perm((perm(((i % 289) + 289) % 289) + ((j % 289) + 289) % 289) % 289) / 289;
function pn(x, y) { const i = Math.floor(x), j = Math.floor(y); let fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = phash(i, j) + (phash(i + 1, j) - phash(i, j)) * fx, b = phash(i, j + 1) + (phash(i + 1, j + 1) - phash(i, j + 1)) * fx; return a + (b - a) * fy; }
const puddleAt = (x, z) => pn(x * .11, z * .11) * .72 + pn(x * .43, z * .43) * .28;
/* how full the puddles are: fills in the rain, dries in the sun */
const PUD = { value: 0 }, pudEdge = () => .84 - .172 * PUD.value;
const wetNow = (x, z) => PUD.value > .1 && puddleAt(x, z) > pudEdge() + .012;
const SURF_NOISE = 'float pm_(float v){return mod((v*34.+1.)*v,289.);}float ph_(vec2 p){return pm_(mod(pm_(mod(p.x,289.))+mod(p.y,289.),289.))/289.;}float pn_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph_(i),ph_(i+vec2(1,0)),f.x),mix(ph_(i+vec2(0,1)),ph_(i+1.),f.x),f.y);}float sh_(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}vec2 sh2_(vec2 p){return vec2(sh_(p),sh_(p+17.3));}float sn_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh_(i),sh_(i+vec2(1,0)),f.x),mix(sh_(i+vec2(0,1)),sh_(i+1.),f.x),f.y);}\n';
function worldShader(m, key, frag, after) {
  m.userData.masonry = true; m.customProgramCacheKey = () => key;
  m.onBeforeCompile = sh => {
    sh.uniforms.uPud = PUD;
    sh.vertexShader = 'varying vec3 vSW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w_ = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w_ = instanceMatrix * w_;\n#endif\n vSW = (modelMatrix * w_).xyz; }');
    sh.fragmentShader = 'varying vec3 vSW;\nuniform float uPud;\nfloat wet_ = 0.;\n' + SURF_NOISE + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + frag);
    if (after) sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + after);
  };
  return m;
}
/* windows of the downtown facade texture are left alone */
const WALL_FRAG = (bw, bh, stone, windows) => `{
 vec3 wn = abs(normalize(cross(dFdx(vSW), dFdy(vSW))));
 float keep = 1.;
${windows ? '\n#ifdef USE_MAP\n{ vec2 c = fract(vMapUv * 4.); if (c.x > .15 && c.x < .85 && c.y > .18 && c.y < .82) keep = 0.; }\n#endif\n' : ''}
 if (wn.y < .6 && keep > 0.) {
  vec2 uv = vec2(wn.x > wn.z ? vSW.z : vSW.x, vSW.y);
  float row = floor(uv.y / ${bh});
  vec2 g = vec2(uv.x / ${bw} + ${stone ? 'sh_(vec2(row, 3.))' : 'mod(row, 2.) * .5'}, uv.y / ${bh});
  vec2 id = floor(g), f = fract(g), fw = fwidth(g);
  vec2 e = min(f, 1. - f) * vec2(${bw}, ${bh});
  float fade = clamp(1.25 - max(fw.x, fw.y) * 2.2, 0., 1.);
  float mortar = 1. - smoothstep(.016, .034, min(e.x, e.y) + ${stone ? '(sn_(uv * 7.) - .5) * .03' : '0.'});
  float r = sh_(id);
  vec3 face = diffuseColor.rgb * (.68 + .55 * r) * (${stone ? '.82 + .36 * sn_(uv * 5.5)' : '.92 + .16 * sn_(uv * 14.)'});
  face *= 1. + .22 * smoothstep(.75, 1., f.y) - .3 * smoothstep(.25, 0., f.y);
  vec3 c = mix(face, diffuseColor.rgb * .45 + vec3(.2, .19, .17), mortar);
  diffuseColor.rgb = mix(diffuseColor.rgb, c, fade);
 }
}`;
const brickify = (m, windows) => worldShader(m, 'brick' + (windows ? 'w' : ''), WALL_FRAG('.62', '.27', false, windows));
const stonify = (m, windows) => worldShader(m, 'stone' + (windows ? 'w' : ''), WALL_FRAG('1.15', '.52', true, windows));
const STUCCO_FRAG = windows => `{ vec3 wn = abs(normalize(cross(dFdx(vSW), dFdy(vSW)))); float keep = 1.;
${windows ? '#ifdef USE_MAP\n{ vec2 c = fract(vMapUv * 4.); if (c.x > .15 && c.x < .85 && c.y > .18 && c.y < .82) keep = 0.; }\n#endif\n' : ''}if (wn.y < .6 && keep > 0.) {
  vec2 uv = vec2(wn.x > wn.z ? vSW.z : vSW.x, vSW.y);
  float grain = sn_(uv * 16.) * .55 + sn_(uv * 38.) * .3 + sn_(uv * 4.5) * .15;
  float trowel = sin(uv.x * 3.1 + sn_(uv * 1.4) * 4.) * .035;
  float base = smoothstep(1.3, 0., uv.y) * .12;
  diffuseColor.rgb *= (.87 + .24 * grain + trowel) * (1. - base);
}}`;
const stuccofy = (m, windows) => worldShader(m, 'stucco' + (windows ? 'w' : ''), STUCCO_FRAG(windows));
/* paving: cracks (voronoi edges, only in worn patches), slab joints, puddles */
const PAVE_FRAG = (slabs, puddle) => `{
 vec2 p = vSW.xz;
 float fw = max(fwidth(p.x), fwidth(p.y));
 float fade = clamp(1.3 - fw * 9., 0., 1.);
 diffuseColor.rgb *= .86 + .28 * sn_(p * .35) * (.6 + .8 * sn_(p * 3.1));
 ${slabs ? 'vec2 s = abs(fract(p / 1.6) - .5) * 1.6; float joint = smoothstep(.77, .8, max(s.x, s.y)); diffuseColor.rgb *= 1. - .34 * joint * fade;' : ''}
 if (fade > 0.) {
  vec2 q = p * .62 + vec2(sn_(p * 2.3), sn_(p * 2.3 + 9.)) * .34, i = floor(q), f = fract(q);
  float a = 8., b = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); float d = length(o + sh2_(i + o) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  float crack = (1. - smoothstep(.004, .024, b - a)) * smoothstep(.45, .72, sn_(p * .16 + 4.));
  diffuseColor.rgb *= 1. - .62 * crack * fade;
 }
 ${puddle ? 'float th_ = .82 - .20 * uPud; wet_ = smoothstep(th_, th_ + .078, pn_(p * .11) * .72 + pn_(p * .43) * .28) * smoothstep(0., .12, uPud); float damp_ = smoothstep(.04, .55, uPud); diffuseColor.rgb *= 1. - .18 * damp_; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .42 + vec3(.05, .07, .10), wet_);' : ''}
}`;
const WET_AFTER = 'roughnessFactor = mix(roughnessFactor, .04, wet_); metalnessFactor = mix(metalnessFactor, .78, wet_);';
const roadify = m => worldShader(m, 'road', PAVE_FRAG(false, true), WET_AFTER);
const walkify = m => worldShader(m, 'walk', PAVE_FRAG(true, true), WET_AFTER);
