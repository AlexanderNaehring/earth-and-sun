// The 3D stage: Sun, Earth, orbit. Knows nothing about the interface.
{
  const { RAD, TILT, orbitAngle, spinFor } = Astro;
  const ORBIT = 6.4, EARTH = 1.7;        // seasons view, not to scale
  const FOV = 18;

  // Cartoon map, drawn from the land outlines
  function paintMap(onlyLand) {
    const cv = document.createElement('canvas'), W = cv.width = 2048, H = cv.height = 1024, c = cv.getContext('2d');
    const px = ([lon, lat]) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
    const coast = new Path2D();
    for (const ring of LAND) {
      // Outlines may cross the date line: unroll the longitudes, then draw the shape on both edges of the map.
      let shift = 0;
      const pts = ring.map(([lon, lat], i) => {
        if (i) { const d = lon - ring[i - 1][0]; if (d > 180) shift -= 360; else if (d < -180) shift += 360; }
        return [lon + shift, lat];
      });
      if (shift) pts.push([pts.at(-1)[0], -90], [pts[0][0], -90]);   // Antarctica goes all the way round
      for (const off of [-360, 0, 360]) {
        pts.forEach(([lon, lat], i) => coast[i ? 'lineTo' : 'moveTo'](...px([lon + off, lat])));
        coast.closePath();
      }
    }
    if (onlyLand) {
      c.fillStyle = '#fff'; c.fill(coast, 'evenodd');
      c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      return cv;
    }
    c.fillStyle = '#5cc04f'; c.fill(coast, 'evenodd');
    c.save(); c.globalCompositeOperation = 'source-atop'; c.filter = 'blur(9px)';
    const patch = (lon, lat, rx, ry, col) => { const [x, y] = px([lon, lat]); c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx / 360 * W, ry / 180 * H, 0, 0, 7); c.fill(); };
    for (const p of [[8, 23, 27, 8], [46, 24, 13, 9], [62, 38, 12, 6], [100, 42, 17, 5], [133, -25, 13, 7], [19, -23, 6, 7], [-110, 34, 9, 6], [-69, -24, 3, 9]]) patch(...p, '#f3cf76');
    for (const p of [[-62, -5, 14, 9], [20, 0, 12, 6], [112, 0, 24, 8]]) patch(...p, '#2f9d4b');
    patch(-42, 73, 17, 13, '#ffffff'); patch(0, -84, 400, 19, '#ffffff'); patch(0, 80, 400, 8, '#eefaff');
    c.restore();
        c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#2494dd'; c.fillRect(0, 0, W, H);
    return cv;
  }

  function sunFace() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    c.fillStyle = '#8a3d00'; c.strokeStyle = '#8a3d00'; c.lineWidth = 8; c.lineCap = 'round';
    for (const x of [88, 168]) { c.beginPath(); c.ellipse(x, 108, 10, 15, 0, 0, 7); c.fill(); }
    c.beginPath(); c.arc(128, 122, 42, .15 * Math.PI, .85 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,110,50,.5)'; for (const x of [58, 198]) { c.beginPath(); c.arc(x, 142, 17, 0, 7); c.fill(); }
    return cv;
  }
  function glow() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    const g = c.createRadialGradient(128, 128, 50, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,205,70,.75)'); g.addColorStop(1, 'rgba(255,180,40,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256); return cv;
  }

  window.createStage = function (canvas) {
    const T = THREE, renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setClearColor('#06324a');
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, .1, 200);
    const tex = cv => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

    // Stars
    const pts = [];
    for (let i = 0; i < 420; i++) {
      const y = 1 - 2 * (i + .5) / 420, a = i * 2.39996 + Math.sin(i * 12.9) * .6, r = Math.sqrt(1 - y * y);
      pts.push(80 * r * Math.cos(a), 80 * y, 80 * r * Math.sin(a));
    }
    const starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    scene.add(new T.Points(starGeo, new T.PointsMaterial({ color: '#bfe6f2', size: 2.4, sizeAttenuation: false })));

    // Sun
    const sun = new T.Group();
    sun.add(new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.MeshBasicMaterial({ color: '#ffd23f' })));
    const halo = new T.Sprite(new T.SpriteMaterial({ map: tex(glow()), blending: T.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(4.2); sun.add(halo);
    const smile = new T.Sprite(new T.SpriteMaterial({ map: tex(sunFace()), depthWrite: false })); smile.scale.setScalar(1.5); sun.add(smile);
    scene.add(sun);

    // Earth: place > lean > spin
    const place = new T.Group(), lean = new T.Group(), spin = new T.Group();
    scene.add(place); place.add(lean); lean.add(spin);
    const uniforms = { map: { value: tex(paintMap(false)) }, land: { value: new T.CanvasTexture(paintMap(true)) }, sunDir: { value: new T.Vector3(-1, 0, 0) }, winter: { value: 0 } };
    spin.add(new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 vUv; varying vec3 vN, vP; varying float vLat;
        void main(){ vUv = uv; vLat = position.y; vN = normalize(mat3(modelMatrix) * normal);
          vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D map, land; uniform vec3 sunDir; uniform float winter;
        varying vec2 vUv; varying vec3 vN, vP; varying float vLat;
        void main(){
          vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
          vec3 col = texture2D(map, vUv).rgb;
          // winter > 0: snow in the north
          float snow = smoothstep(0., .1, vLat - mix(.98, .74, clamp(winter, 0., 1.))) * texture2D(land, vUv).r;
          col = mix(col, vec3(.95, .98, 1.), snow);
          float s = dot(n, sunDir), lit = smoothstep(-.05, .1, s);
          vec3 day = col * (.8 + .28 * max(s, 0.)), night = col * vec3(.07, .11, .24) + vec3(.004, .012, .04);
          col = mix(night, day, lit);
          float rim = pow(1. - max(dot(n, v), 0.), 3.);
          col += rim * mix(vec3(.03, .09, .2), vec3(.3, .55, .7), lit);
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }`,
    })));
    const ring = (r, color, opacity, y = 0) => {
      const a = []; for (let i = 0; i < 160; i++) a.push(r * Math.cos(i / 80 * Math.PI), y, r * Math.sin(i / 80 * Math.PI));
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
      return new T.LineLoop(g, new T.LineBasicMaterial({ color, transparent: true, opacity }));
    };
    const equator = ring(1.004, '#ffffff', .75); lean.add(equator);
    const red = new T.MeshBasicMaterial({ color: '#ff5a36' });
    lean.add(new T.Mesh(new T.CylinderGeometry(.03, .03, 2.75, 12), red));
    for (const y of [-1.375, 1.375]) { const b = new T.Mesh(new T.SphereGeometry(.075, 16, 12), red); b.position.y = y; lean.add(b); }

    const orbit = ring(ORBIT, '#ffe58a', .8); scene.add(orbit);

    // Sunlight travelling to the Earth
    const N = 32, rays = new T.InstancedMesh(new T.CapsuleGeometry(.022, .28, 3, 6), new T.MeshBasicMaterial({ color: '#ffe58a' }), N), m = new T.Matrix4(), turn = new T.Matrix4().makeRotationZ(Math.PI / 2);
    rays.frustumCulled = false; scene.add(rays);
    const RAYS = Array.from({ length: N }, (_, i) => {
      const r = .94 * Math.sqrt((i + .5) / N), a = i * 2.39996;
      return { y: r * Math.cos(a), z: r * Math.sin(a), hit: -Math.sqrt(1 - r * r), t: (i * .7548 + .13 * (i % 7)) % 1 };
    });

    let mode = 'day', size = [1, 1];
    const target = new T.Vector3();
    function frameCamera() {
      const aspect = size[0] / size[1], t = Math.tan(FOV / 2 * RAD);
      const day = mode === 'day', halfW = day ? 3.0 : ORBIT + 2.2, halfH = day ? 1.62 : 6.1, up = (day ? 35 : 37) * RAD;
      // Leave room for the hint above and the slider below
      const top = 44, bottom = 100, free = Math.max(size[1] - top - bottom, 80);
      const dist = Math.max(halfW / (t * aspect), halfH / t * size[1] / free);
      target.set(day ? -1.25 : 0, 0, 0);
      camera.position.set(target.x, Math.sin(up) * dist, Math.cos(up) * dist);
      camera.lookAt(target); camera.aspect = aspect; camera.setViewOffset(size[0], size[1], 0, (bottom - top) / 2, size[0], size[1]); camera.updateMatrixWorld();
    }

    const p = new T.Vector3(), q = new T.Vector3(), ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), axis = new T.Vector3();
    const toScreen = v => { v.project(camera); return [(v.x + 1) / 2 * size[0], (1 - v.y) / 2 * size[1]]; };

    return {
      resize(w, h) { if (w && h) { size = [w, h]; renderer.setSize(w, h, false); frameCamera(); } },
      // s: { mode, utc, day, tilt, clock }
      draw(s) {
        if (s.mode !== mode) { mode = s.mode; }
        frameCamera();
        const isDay = mode === 'day';
        orbit.visible = !isDay; rays.visible = isDay; equator.visible = !isDay;
        if (isDay) {
          // Equinox: the axis leans towards the viewer, so day and night are equally long.
          place.position.set(0, 0, 0); place.scale.setScalar(1);
          lean.rotation.set(TILT * RAD, 0, 0); spin.rotation.y = spinFor(s.utc) * RAD;
          sun.position.set(-4.0, 0, 0); sun.scale.setScalar(1.35);
          uniforms.sunDir.value.set(-1, 0, 0); uniforms.winter.value = 0;
          RAYS.forEach((r, i) => { const t = (r.t + s.clock * .16) % 1; m.makeTranslation(-2.6 + t * (r.hit - .2 + 2.6), r.y, r.z).multiply(turn); rays.setMatrixAt(i, m); });
          rays.instanceMatrix.needsUpdate = true;
        } else {
          const a = orbitAngle(s.day);
          place.position.set(ORBIT * Math.cos(a), 0, -ORBIT * Math.sin(a)); place.scale.setScalar(EARTH);
          lean.rotation.set(0, 0, -s.tilt * RAD); spin.rotation.y = (270 - 40) * RAD;  // Europe and Africa face the viewer
          sun.position.set(0, 0, 0); sun.scale.setScalar(1.5);
          uniforms.sunDir.value.copy(place.position).negate().normalize();
          uniforms.winter.value = Math.cos(a) * s.tilt / TILT;
        }
        // Keep the smile just in front of the Sun
        smile.position.copy(camera.position).sub(sun.position).normalize().multiplyScalar(1.02);
        scene.updateMatrixWorld(true);
        renderer.render(scene, camera);
      },
      // Where a town is on the screen, and whether the globe hides it
      locate(lat, lon) {
        p.set(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD));
        spin.localToWorld(p); q.copy(p).sub(place.position).normalize();
        const seen = q.dot(axis.copy(camera.position).sub(p).normalize()) > -.02;
        const [x, y] = toScreen(p); return { x, y, seen };
      },
      station(day) { const a = orbitAngle(day); p.set((ORBIT) * Math.cos(a), 0, -(ORBIT) * Math.sin(a)); const [x, y] = toScreen(p); return { x, y }; },
      // Angle around the Sun under a screen point (seasons view)
      angleAt(x, y) {
        ray.setFromCamera(new T.Vector2(x / size[0] * 2 - 1, 1 - y / size[1] * 2), camera);
        return ray.ray.intersectPlane(ground, p) ? Math.atan2(-p.z, p.x) : null;
      },
      earthPixels() { p.copy(place.position); const a = toScreen(p); q.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(place.scale.x).add(place.position); return Math.abs(toScreen(q)[0] - a[0]); },
    };
  };
}
