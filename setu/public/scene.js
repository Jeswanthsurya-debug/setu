/* Chaos-to-bridge particle scene. window.Scene.setOrder(0..1) morphs random dust into an arch bridge. */
(function () {
  const canvas = document.getElementById('scene');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.THREE || !canvas) { window.Scene = { setOrder() {} }; return; }
  const N = 1500, R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 100); cam.position.z = 9;
  const chaos = new Float32Array(N * 3), order = new Float32Array(N * 3), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = (i % 500) / 499, band = Math.floor(i / 500);
    const x = -5 + 10 * u;
    let y, z = (Math.random() - .5) * .6;
    if (band === 0) y = -1.4; else if (band === 1) y = 2.6 * Math.sin(Math.PI * u) - 1.4; else y = -1.4 + (2.6 * Math.sin(Math.PI * u)) * Math.random();
    order.set([x, y, z], i * 3);
    const r = 4 + Math.random() * 6, a = Math.random() * 6.283, b = Math.random() * 3.1416;
    chaos.set([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], i * 3);
  }
  pos.set(chaos);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe2c48c, size: .05, transparent: true, opacity: .85 }));
  scene.add(pts);
  let k = 0, target = 0, mx = 0, my = 0, t0 = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  addEventListener('resize', size); size();
  function frame(t) {
    k += (target - k) * .035;
    const wob = (1 - k) * .004;
    for (let i = 0; i < N * 3; i++) pos[i] = chaos[i] + (order[i] - chaos[i]) * k + Math.sin(t * .001 + i) * wob * 8;
    g.attributes.position.needsUpdate = true;
    pts.rotation.y += ((1 - k) * .002 + (mx * .4 - pts.rotation.y) * .02 * k);
    pts.rotation.x += (my * .2 - pts.rotation.x) * .03;
    R.render(scene, cam);
    if (!reduce) requestAnimationFrame(frame);
  }
  if (reduce) { k = 1; target = 1; frame(0); } else requestAnimationFrame(frame);
  window.Scene = { setOrder(v) { target = v; if (reduce) { k = v; frame(0); } } };
})();
