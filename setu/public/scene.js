/* Chaos-to-bridge particles, morphed on the GPU. three.js loads lazily: local copy first, CDN fallback. */
(function () {
  'use strict';
  const canvas = document.getElementById('scene');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  let pending = 0, api = null;
  window.Scene = { setOrder(v) { pending = v; if (api) api.setOrder(v); } };
  const load = src => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.append(s); });

  const VERT = 'attribute vec3 aOrder;uniform float uK,uT,uSize;void main(){vec3 p=mix(position,aOrder,uK);p+=sin(uT+position*3.0)*0.06*(1.0-uK);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_PointSize=uSize/-mv.z;gl_Position=projectionMatrix*mv;}';
  const FRAG = 'void main(){if(length(gl_PointCoord-0.5)>0.5)discard;gl_FragColor=vec4(0.886,0.769,0.549,0.85);}';

  function start() {
    const THREE = window.THREE, N = 1500, pr = Math.min(devicePixelRatio, 2);
    const R = new THREE.WebGLRenderer({ canvas, alpha: true }); R.setPixelRatio(pr);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 100); cam.position.z = 9;
    const chaos = new Float32Array(N * 3), order = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = (i % 500) / 499, band = Math.floor(i / 500), arch = 2.6 * Math.sin(Math.PI * u);
      const y = band === 0 ? -1.4 : band === 1 ? arch - 1.4 : -1.4 + arch * Math.random();
      order.set([-5 + 10 * u, y, (Math.random() - .5) * .6], i * 3);
      const r = 4 + Math.random() * 6, a = Math.random() * 6.283, b = Math.random() * 3.1416;
      chaos.set([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(chaos, 3)); g.setAttribute('aOrder', new THREE.BufferAttribute(order, 3));
    const mat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uT: { value: 0 }, uSize: { value: 22 * pr } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false });
    const pts = new THREE.Points(g, mat); scene.add(pts);

    let k = 0, target = 0, visible = true, raf = 0, mx = 0, my = 0;
    const size = () => { R.setSize(canvas.clientWidth, canvas.clientHeight, false); cam.aspect = canvas.clientWidth / canvas.clientHeight; cam.updateProjectionMatrix(); };
    const draw = t => {
      k += (target - k) * .035; mat.uniforms.uK.value = k; mat.uniforms.uT.value = t * .001;
      pts.rotation.y += (1 - k) * .002 + (mx * .4 - pts.rotation.y) * .02 * k; pts.rotation.x += (my * .2 - pts.rotation.x) * .03;
      R.render(scene, cam);
    };
    const loop = t => { raf = 0; if (!visible || document.hidden) return; draw(t); raf = requestAnimationFrame(loop); };
    const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
    addEventListener('resize', size, { passive: true }); size();
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    new IntersectionObserver(e => { visible = e[0].isIntersecting; kick(); }).observe(canvas);
    document.addEventListener('visibilitychange', kick);
    api = { setOrder(v) { target = v; if (reduce) { k = v; draw(0); } else kick(); } };
    api.setOrder(pending);
  }
  const boot = () => load('/vendor/three.min.js').catch(() => load(CDN)).then(start).catch(() => { /* decorative only */ });
  if ('requestIdleCallback' in window) requestIdleCallback(boot, { timeout: 2000 }); else setTimeout(boot, 300);
})();
