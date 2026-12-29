// 2D drawings: the friends' faces and what they see outside.
{
  const { RAD, clamp, altitude } = Astro;

  const FRIENDS = window.FRIENDS = {
    lena:  { name: 'Lena',  lat: 51,  lon: 10,  zone: 1,  skin: '#ffd9b8', hair: '#e8a33d', style: 'plaits', shirt: '#ff6b4a' },
    yuki:  { name: 'Yuki',  lat: 36,  lon: 138, zone: 9,  skin: '#ffdcb5', hair: '#2b2430', style: 'bob',    shirt: '#3fb8a8' },
    luiza: { name: 'Luiza', lat: -15, lon: -47, zone: -3, skin: '#c98a5b', hair: '#4a2c1d', style: 'curls',  shirt: '#ffd23f' },
    thabo: { name: 'Thabo', lat: -29, lon: 25,  zone: 2,  skin: '#8a5636', hair: '#1f1714', style: 'short',  shirt: '#4aa8ff' },
  };

  const mix = (a, b, t) => {
    const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const [x, y] = [p(a), p(b)];
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join('');
  };
  const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const box = (c, x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

  function face(c, x, y, r, f, { sleep = false, hat = '' } = {}) {
    c.save(); c.translate(x, y); c.scale(r, r);
    if (f.style === 'plaits') { dot(c, -1, .45, .3, f.hair); dot(c, 1, .45, .3, f.hair); dot(c, -1.05, .85, .22, f.hair); dot(c, 1.05, .85, .22, f.hair); }
    if (f.style === 'bob') box(c, -1.1, -.6, 2.2, 1.5, .5, f.hair);
    if (f.style === 'curls') for (let a = -200; a <= 20; a += 27) dot(c, Math.cos(a * RAD) * .92, Math.sin(a * RAD) * .92, .36, f.hair);
    dot(c, 0, 0, 1, f.skin);
    c.fillStyle = f.hair; c.beginPath();
    if (f.style === 'short') { c.arc(0, 0, 1.03, 1.07 * Math.PI, 1.93 * Math.PI); c.quadraticCurveTo(0, -.75, -1, -.22); }
    else { c.arc(0, 0, 1.03, Math.PI, 2 * Math.PI); c.quadraticCurveTo(.5, -.62, 0, -.55); c.quadraticCurveTo(-.5, -.62, -1.03, 0); }
    c.fill();
    c.strokeStyle = '#2a1a16'; c.lineWidth = .11; c.lineCap = 'round';
    for (const s of [-1, 1]) {
      dot(c, s * .58, .34, .17, 'rgba(255,90,70,.35)');
      if (sleep) { c.beginPath(); c.arc(s * .36, .02, .17, .15 * Math.PI, .85 * Math.PI); c.stroke(); }
      else dot(c, s * .36, .06, .13, '#2a1a16');
    }
    c.beginPath();
    if (sleep) c.arc(0, .5, .1, 0, 7); else c.arc(0, .28, .34, .15 * Math.PI, .85 * Math.PI);
    c.stroke();
    if (hat === 'winter') {
      c.fillStyle = '#d8344a'; c.beginPath(); c.arc(0, -.3, 1.02, Math.PI, 0); c.fill();
      box(c, -1.12, -.46, 2.24, .36, .16, '#fff'); dot(c, 0, -1.4, .26, '#fff');
    }
    if (hat === 'summer') {
      c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, -.42, .8, Math.PI, 0); c.fill();
      c.beginPath(); c.ellipse(0, -.42, 1.5, .24, 0, 0, 7); c.fill(); box(c, -.8, -.66, 1.6, .2, 0, '#ff6b4a');
    }
    c.restore();
  }

  function kid(c, x, ground, h, f, season) {
    const r = h * .2, cold = season === 'winter';
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, ground, r * 1.4, r * .3, 0, 0, 7); c.fill();
    box(c, x - r * .62, ground - h * .28, r * .48, h * .28, 3, '#3a4a78'); box(c, x + r * .14, ground - h * .28, r * .48, h * .28, 3, '#3a4a78');
    const arm = cold ? f.shirt : f.skin;
    box(c, x - r * 1.25, ground - h * .6, r * .42, h * .27, 4, arm); box(c, x + r * .83, ground - h * .6, r * .42, h * .27, 4, arm);
    box(c, x - r * .85, ground - h * .63, r * 1.7, h * .4, r * .4, f.shirt);
    face(c, x, ground - h * .78, r, f, { hat: season === 'winter' || season === 'summer' ? season : '' });
    if (cold) box(c, x - r * .8, ground - h * .62, r * 1.6, h * .08, 4, '#fff');
  }

  const LEAF = { winter: null, spring: '#9bd45a', summer: '#3f9e46', autumn: '#ef8a2c', none: '#6cba4e' };
  const GRASS = { winter: '#b9b27e', spring: '#8fd15c', summer: '#63b84d', autumn: '#c3b04a', none: '#7cc455' };

  function tree(c, x, ground, h, season) {
    c.strokeStyle = '#7a4a2c'; c.lineCap = 'round';
    const twig = (x1, y1, x2, y2, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    twig(x, ground, x, ground - h * .6, h * .09);
    for (const [y, dx, dy] of [[.42, -.22, .22], [.48, .24, .24], [.58, -.12, .3], [.58, .1, .32]]) twig(x, ground - h * y, x + dx * h, ground - h * (y + dy), h * .04);
    const leaf = LEAF[season];
    if (!leaf) return;
    const blobs = [[-.22, .62, .2], [.24, .64, .2], [0, .82, .24], [0, .6, .2]];
    for (const [dx, y, r] of blobs) dot(c, x + dx * h, ground - y * h, r * h, leaf);
    dot(c, x - .08 * h, ground - .88 * h, .12 * h, mix(leaf, '#ffffff', .22));
    if (season === 'spring') for (const [dx, y] of [[-.28, .66], [-.1, .56], [.1, .78], [.28, .7], [-.06, .95], [.2, .55]]) dot(c, x + dx * h, ground - y * h, .035 * h, '#ff9ec4');
    if (season === 'autumn') for (const [dx, y] of [[-.4, .02], [-.2, -.05], [.3, .01], [.42, -.06], [.16, .25]]) dot(c, x + dx * h, ground - y * h, .035 * h, '#d9541e');
  }

  // A snowman, only where Lena has winter
  function snowman(c, x, g, h) {
    dot(c, x, g - h * .25, h * .28, '#fff'); dot(c, x, g - h * .68, h * .2, '#fff');
    dot(c, x - h * .07, g - h * .72, h * .025, '#222'); dot(c, x + h * .07, g - h * .72, h * .025, '#222');
    c.fillStyle = '#ff7a2c'; c.beginPath(); c.moveTo(x, g - h * .69); c.lineTo(x + h * .2, g - h * .64); c.lineTo(x, g - h * .62); c.fill();
  }

  // o: { friend, dec, hour (hour angle in degrees), season, path (draw the Sun's way) }
  function sky(cv, o) {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const c = cv.getContext('2d'), f = o.friend, ground = h * .8;
    c.setTransform(d, 0, 0, d, 0, 0);
    const alt = altitude(f.lat, o.dec, o.hour);
    const day = clamp((alt + 8) / 20, 0, 1), dusk = clamp(1 - Math.abs(alt - 1) / 13, 0, 1);

    const g = c.createLinearGradient(0, 0, 0, ground);
    g.addColorStop(0, mix(mix('#0a2350', '#3fb2ea', day), '#4c5fa8', dusk * .5));
    g.addColorStop(1, mix(mix('#1d4377', '#c2ecfb', day), '#ff9a56', dusk * .9));
    c.fillStyle = g; c.fillRect(0, 0, w, h);

    if (day < .9) {
      c.globalAlpha = 1 - day;
      for (let i = 0; i < 34; i++) dot(c, (i * 97.3 % 100) / 100 * w, (i * 41.7 % 100) / 100 * ground * .85, i % 5 ? .9 : 1.7, '#fff');
      c.globalAlpha = 1;
    }

    // North of the Sun you look south and it travels left to right; south of it, right to left.
    const dir = f.lat >= 0 ? 1 : -1, sunR = h * .085;
    // Without the path only the time of day matters, so noon always reaches the top.
    const top = o.path ? 1 : Math.sin(altitude(f.lat, o.dec, 0) * RAD);
    const at = H => [w / 2 + dir * H / 135 * w * .47, ground - Math.sin(altitude(f.lat, o.dec, H) * RAD) / top * (ground - sunR * 1.5)];
    if (o.path) {
      c.setLineDash([2, 8]); c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = '#fff'; c.beginPath();
      for (let H = -180, pen = false; H <= 180; H += 3) {
        if (altitude(f.lat, o.dec, H) < 0) { pen = false; continue; }
        c[pen ? 'lineTo' : 'moveTo'](...at(H)); pen = true;
      }
      c.stroke(); c.setLineDash([]);
    }
    const [sx, sy] = at(o.hour);
    dot(c, sx, sy, sunR * 1.55, 'rgba(255,225,110,.4)'); dot(c, sx, sy, sunR, mix('#ff8a3c', '#ffd92e', alt / 25));

    const snow = o.season === 'winter' && f.lat > 40, grass = snow ? '#ffffff' : GRASS[o.season];
    const dim = col => mix(col, '#122a4d', (1 - day) * .62);
    c.fillStyle = dim(mix(grass, '#5fa8b8', .3)); c.beginPath(); c.ellipse(w * .2, h * 1.02, w * .5, h * .34, 0, 0, 7); c.fill();
    c.fillStyle = dim(grass); c.beginPath(); c.ellipse(w * .6, h * 1.32, w * .95, h * .54, 0, 0, 7); c.fill();

    c.save(); if (day < 1) c.filter = `brightness(${.5 + day * .5})`;
    const u = Math.min(h, w * .72);
    tree(c, w * .2, h * .88, u * .5, o.season);
    if (o.house) {
      const x = w * .84, y = h * .88, s = u * .26;
      box(c, x - s * .6, y - s * .8, s * 1.2, s * .8, 2, '#fff3dc');
      c.fillStyle = '#d8553f'; c.beginPath(); c.moveTo(x - s * .78, y - s * .78); c.lineTo(x, y - s * 1.4); c.lineTo(x + s * .78, y - s * .78); c.fill();
      box(c, x + s * .12, y - s * .5, s * .3, s * .5, 2, '#8a5636');
    } else if (snow) snowman(c, w * .9, h * .95, u * .28);
    if (!o.house || day > .35) kid(c, w * (o.house ? .47 : .72), h * .93, u * .46, f, o.season);
    c.restore();
    if (o.house) {
      const s = u * .26; // bedroom window glows at night, with the friend asleep inside
      box(c, w * .84 - s * .45, h * .88 - s * .6, s * .42, s * .36, 2, day > .35 ? '#8fd0ea' : '#ffd23f');
      if (day <= .35) { c.fillStyle = '#fff'; c.font = `700 ${u * .09}px "Baloo 2", sans-serif`; c.fillText('z', w * .84 + s * .25, h * .88 - s * 1.4); c.fillText('Z', w * .84 + s * .5, h * .88 - s * 1.75); }
    }
  }

  window.Pictures = { face, sky };
}
