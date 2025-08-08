(function () {
  const canvas = document.getElementById('tutorNetworkCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const DPR = Math.max(1, window.devicePixelRatio || 1);

  // Pull brand colors from CSS variables so CSS tweaks propagate here
  const cs = getComputedStyle(document.documentElement);
  const brand1 = (cs.getPropertyValue('--brand-1') || '#6c5ce7').trim();
  const brand2 = (cs.getPropertyValue('--brand-2') || '#4fb3ff').trim();

  // helper to apply alpha to hex colors
  function hexToRgba(hex, a) {
    let h = hex.replace('#', '').trim();
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  let W = 0, H = 0;
  const padding = 24;
  let projection, path, baseTranslate = [0, 0];
  const mouse = { x: -9999, y: -9999 };
  let parallax = { x: 0, y: 0 };
  let running = true;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) running = false;

  // City markers (lat, lon)
  const cities = [
    { n: 'San Francisco', lat: 37.77, lon: -122.42 },
    { n: 'New York',      lat: 40.71, lon: -74.00 },
    { n: 'Toronto',       lat: 43.65, lon: -79.38 },
    { n: 'Mexico City',   lat: 19.43, lon: -99.13 },
    { n: 'São Paulo',     lat: -23.55, lon: -46.63 },
    { n: 'London',        lat: 51.51, lon: -0.13 },
    { n: 'Paris',         lat: 48.85, lon: 2.35 },
    { n: 'Berlin',        lat: 52.52, lon: 13.40 },
    { n: 'Dubai',         lat: 25.20, lon: 55.27 },
    { n: 'Nairobi',       lat: -1.29, lon: 36.82 },
    { n: 'Johannesburg',  lat: -26.20, lon: 28.03 },
    { n: 'Delhi',         lat: 28.61, lon: 77.20 },
    { n: 'Singapore',     lat: 1.35, lon: 103.82 },
    { n: 'Hong Kong',     lat: 22.32, lon: 114.17 },
    { n: 'Seoul',         lat: 37.57, lon: 126.98 },
    { n: 'Tokyo',         lat: 35.68, lon: 139.65 },
    { n: 'Sydney',        lat: -33.86, lon: 151.21 },
    { n: 'Auckland',      lat: -36.85, lon: 174.77 }
  ];
  const cityByName = new Map(cities.map(c => [c.n, c]));

  // Build connections: keep showcase arcs, then ensure everyone connects via MST
  function generateArcs() {
    const showcase = [
      ['San Francisco', 'Tokyo'], ['New York', 'London'], ['London', 'Dubai'],
      ['Dubai', 'Singapore'], ['Singapore', 'Sydney'], ['Toronto', 'Berlin'],
      ['São Paulo', 'New York'], ['Mexico City', 'New York'], ['New York', 'Nairobi']
    ];
    const edgeSet = new Set();
    const add = (a, b) => {
      const k = a < b ? a + '|' + b : b + '|' + a;
      edgeSet.add(k);
    };
    // add showcase
    for (const [a, b] of showcase) if (cityByName.has(a) && cityByName.has(b)) add(a, b);

    // Prim's MST to ensure all cities are connected at least once
    if (cities.length > 1) {
      const visited = new Set([cities[0].n]);
      while (visited.size < cities.length) {
        let best = null, bestD = Infinity, from = null, to = null;
        for (const va of cities) if (visited.has(va.n)) {
          for (const vb of cities) if (!visited.has(vb.n)) {
            const d = d3.geoDistance([va.lon, va.lat], [vb.lon, vb.lat]);
            if (d < bestD) { bestD = d; from = va.n; to = vb.n; best = true; }
          }
        }
        if (best) { add(from, to); visited.add(to); } else break;
      }
    }
    return Array.from(edgeSet).map(k => k.split('|'));
  }

  let arcs = generateArcs();

  let land; // GeoJSON land multipolygon
  const graticule = d3.geoGraticule().step([30, 30]); // fewer, cleaner lines

  async function loadData() {
    const res = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json');
    const world = await res.json();
    land = topojson.feature(world, world.objects.land);
  }

  function sizeCanvas() {
    const wrap = canvas.parentElement;
    W = wrap.clientWidth;
    H = Math.max(300, Math.min(480, Math.round(wrap.clientWidth * 0.42)));
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    // Natural Earth projection fitted to the canvas
    projection = d3.geoNaturalEarth1();
    projection.fitExtent([[padding, padding], [W - padding, H - padding]], { type: 'Sphere' });
    baseTranslate = projection.translate();
    path = d3.geoPath(projection, ctx);
  }

  function drawGraticule() {
    ctx.save();
    ctx.strokeStyle = 'rgba(99,102,241,0.06)'; // lighter & fewer lines
    ctx.lineWidth = 1;
    ctx.beginPath();
    path(graticule());
    ctx.stroke();
    ctx.restore();
  }

  function drawLand() {
    if (!land) return;
    ctx.save();
    ctx.fillStyle = 'rgba(99,102,241,0.06)';
    ctx.strokeStyle = 'rgba(99,102,241,0.14)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    path(land);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function projectPoint(lat, lon) {
    const p = projection([lon, lat]);
    return p ? { x: p[0], y: p[1] } : { x: -9999, y: -9999 };
  }

  // Larger, clearer person marker drawn at screen coords
  function drawMarkerXY(x, y) {
    ctx.save();
    const haloR = 18; // bigger halo
    const headR = 4;  // bigger head
    // halo
    const g = ctx.createRadialGradient(x, y, 0, x, y, haloR);
    g.addColorStop(0, hexToRgba(brand1, 0.18));
    g.addColorStop(1, hexToRgba(brand1, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, haloR, 0, Math.PI * 2); ctx.fill();
    // body
    ctx.fillStyle = brand1;
    if (ctx.roundRect) {
      ctx.beginPath(); ctx.roundRect(x - 5, y - 7, 10, 12, 4); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(x - 5, y + 5); ctx.lineTo(x + 5, y + 5); ctx.lineTo(x, y - 7); ctx.closePath(); ctx.fill();
    }
    // head
    ctx.fillStyle = brand2;
    ctx.beginPath(); ctx.arc(x, y - 12, headR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Simple screen-space collision resolution so people don't overlap
  function layoutMarkerPoints() {
    const pts = cities.map(c => {
      const p = projection([c.lon, c.lat]);
      return { c, x: p ? p[0] : -9999, y: p ? p[1] : -9999 };
    });
    const minDist = 22; // minimum distance between markers
    const iters = 8;
    for (let k = 0; k < iters; k++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          let dx = b.x - a.x, dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          const md2 = minDist * minDist;
          if (d2 > 0 && d2 < md2) {
            const d = Math.sqrt(d2);
            const overlap = (minDist - d) / 2;
            const ux = dx / d, uy = dy / d;
            a.x -= ux * overlap; a.y -= uy * overlap;
            b.x += ux * overlap; b.y += uy * overlap;
          }
        }
      }
      // clamp inside canvas padding
      for (const p of pts) {
        p.x = Math.max(padding, Math.min(W - padding, p.x));
        p.y = Math.max(padding, Math.min(H - padding, p.y));
      }
    }
    return pts;
  }

  function drawArc(a, b, time) {
    // Great-circle via d3.geoInterpolate
    const interp = d3.geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
    const steps = 64;
    ctx.save();
    const A = projectPoint(a.lat, a.lon); const B = projectPoint(b.lat, b.lon);
    const grad = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
    grad.addColorStop(0, hexToRgba(brand1, 0.28));
    grad.addColorStop(1, hexToRgba(brand2, 0.28));
    ctx.strokeStyle = grad; ctx.lineWidth = 1.3;
    ctx.beginPath();
    let prevLL = null;
    for (let i = 0; i <= steps; i++) {
      const ll = interp(i / steps); // [lon, lat]
      const p = projection(ll);
      if (!p) continue;
      if (!prevLL || Math.abs(ll[0] - prevLL[0]) > 180 - 1e-6) {
        ctx.moveTo(p[0], p[1]);
      } else {
        ctx.lineTo(p[0], p[1]);
      }
      prevLL = ll;
    }
    ctx.stroke();

    if (time !== undefined) {
      const t = (time % 1);
      const sp = projection(interp(t));
      if (sp) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(sp[0], sp[1], 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function render(time = 0) {
    ctx.clearRect(0, 0, W, H);

    // soft cursor glow
    if (mouse.x > -9990) {
      const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 140);
      g.addColorStop(0, 'rgba(0,210,255,0.10)');
      g.addColorStop(1, 'rgba(0,210,255,0.0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    drawGraticule();
    drawLand();

    const t = (time || 0) * 0.00008;
    for (let i = 0; i < arcs.length; i++) {
      const [an, bn] = arcs[i];
      const A = cityByName.get(an), B = cityByName.get(bn);
      if (A && B) drawArc(A, B, t + i * 0.2);
    }

    // compute non-overlapping marker positions for this frame
    const pts = layoutMarkerPoints();
    for (const p of pts) drawMarkerXY(p.x, p.y);
  }

  function tick(time) {
    if (!running) return;
    render(time);
    requestAnimationFrame(tick);
  }

  function onMove(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches && e.touches[0].clientX) ?? -9999;
    const clientY = e.clientY ?? (e.touches && e.touches[0].clientY) ?? -9999;
    mouse.x = clientX - rect.left;
    mouse.y = clientY - rect.top;
    // gentle projection parallax (±6px)
    const tx = ((mouse.x / rect.width) - 0.5) * 6;
    const ty = ((mouse.y / rect.height) - 0.5) * 6;
    parallax.x = parallax.x * 0.95 + tx * 0.05;
    parallax.y = parallax.y * 0.95 + ty * 0.05;
    projection.translate([baseTranslate[0] + parallax.x, baseTranslate[1] + parallax.y]);
    if (!running) render(0);
  }

  function onLeave() {
    mouse.x = -9999; mouse.y = -9999;
    parallax.x = 0; parallax.y = 0;
    projection.translate(baseTranslate);
    if (!running) render(0);
  }

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (running) requestAnimationFrame(tick);
  });

  window.addEventListener('resize', () => { sizeCanvas(); if (!running) render(0); });
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('touchmove', onMove, { passive: true });
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('touchend', onLeave);

  (async function init() {
    await loadData();
    sizeCanvas();
    if (running) requestAnimationFrame(tick); else render(0);
  })();
})();
