// =====================================================
//  VÄDRET: på Titan regnar det flytande metan. Dropparna är stora och faller sakta,
//  för luften är tjock och man väger bara lite
// =====================================================
const REGNLADA = [36, 22, 36];                                // dropparna finns bara i en låda runt dig
const regnet = (() => {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 * 3 }, Math.random), 3));
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tid: { value: 0 }, mitt: { value: new THREE.Vector3() }, styrka: { value: 0 }, natt01 },
    vertexShader: `uniform float tid; uniform vec3 mitt; varying float syns;
      void main() {
        vec3 B = vec3(${REGNLADA.map(v => v.toFixed(1)).join(', ')}), q = position * B;
        q.y -= tid * (1.7 + 0.7 * fract(position.x * 7.0));
        q.x += tid * 0.25;
        vec3 d = mod(q - mitt, B) - B * 0.5;
        vec4 p = viewMatrix * vec4(mitt + d, 1.0);
        syns = smoothstep(0.8, 2.5, -p.z) * (1.0 - smoothstep(11.0, 18.0, length(d.xz)));
        gl_PointSize = clamp(95.0 / max(0.5, -p.z), 3.0, 34.0);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform float styrka; uniform float natt01; varying float syns;
      void main() {
        vec2 c = gl_PointCoord - 0.5; c.x *= 2.8 + 2.2 * (0.5 - gl_PointCoord.y);
        float d = length(c);
        if (d > 0.5) discard;
        vec3 f = mix(vec3(0.86, 0.50, 0.20), vec3(1.0, 0.90, 0.70), smoothstep(0.42, 0.1, d));
        gl_FragColor = vec4(f * mix(1.0, 0.55, natt01), 0.62 * styrka * syns * smoothstep(0.5, 0.38, d));
      }`,
  }));
  m.frustumCulled = false;
  m.visible = false;
  scen.add(m);
  return m;
})();
let sagtRegn = false, torrt = 0;
// En regnskur på två minuter var nionde minut
const regnar = () => { const c = klocka % 540; return tranar || !startat ? 0 : mjuk(380, 400, c) * (1 - mjuk(480, 500, c)); };
function uppdateraVader(dt, tid) {
  const regn = regnar(), p = kamera.position, tak = iSkeppet || iGrottan(spelare) || falten.some(f => f.niva > 0 && Math.hypot(p.x - f.x, p.z - f.z) < f.r);
  torrt += ((tak ? 1 : 0) - torrt) * Math.min(1, dt * 4);     // under tak och i magnetfälten är det torrt
  const u = regnet.material.uniforms;
  u.styrka.value = regn * (1 - torrt);
  regnet.visible = u.styrka.value > 0.01;
  u.tid.value = tid % 3600;
  u.mitt.value.copy(p);
  himmel.material.uniforms.regn.value = regn;
  scen.fog.near = 30 - 8 * regn;
  scen.fog.far -= (28 + 35 * regn) * (1 - morker);            // disen är tjockare än på jorden, och tjockast när det regnar
  if (regn > 0.5 && !sagtRegn && spelar && !dator.samtal) { sagtRegn = true; prata('Det regnar flytande metan! På Titan faller dropparna jättesakta.', 6); }
}
