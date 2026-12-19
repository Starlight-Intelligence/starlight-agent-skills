/* Original field sprites and masonry for the Bellwater Sluice.
   World positions represent feet. Scenery is cached; animated actors are painted in depth order. */
const ink = '#172a2a',
  dark = '#122727',
  brass = '#ebc582',
  salt = '#e6dfb0';
const TAU = Math.PI * 2;

function path(c, points, color, outline, weight = 1) {
  c.beginPath();
  points.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (outline) {
    c.strokeStyle = outline;
    c.lineWidth = weight;
    c.stroke();
  }
}

function stroke(c, points, color, width = 1) {
  c.beginPath();
  points.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function ellipse(c, x, y, rx, ry, fill, edge, width = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
}

function rect(c, x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function seededRandom(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Hand-cut field cartographer. The copper mantlet, loose cream sleeves, scroll and fork
// carry the same identity anchors as the expedition's authored landing portrait.
const portrait = [
  '       hhhh       ',
  '      hnnhhh      ',
  '     hhhhDNhh     ',
  '     hnnsuNhh     ',
  '      uuanNh      ',
  '       auD        ',
  '    rrriDbsv      ',
  '   rRRoOrrsVv     ',
  '  rRROoOrrssVv    ',
  '  OoooRrRRsbvVV   ',
  ' rrrOOrrRrkB  v   ',
  '   UYuuDrBkk      ',
  '   Yu ddrBkk      ',
  '    aauuBggK      ',
  '     tooggKk      ',
  '    qkKKgGGg      ',
  '   qqKKKggGg      ',
  '   sqKKKgGGK      ',
  '    kKKKKggK      ',
  '     KKKKgg       ',
];
const dyes = {
  h: '#262925',
  n: '#42382c',
  D: '#593e2f',
  N: '#71523d',
  s: '#c8a16c',
  u: '#ecc18b',
  a: '#b67b54',
  r: '#762e22',
  R: '#d05d31',
  o: '#ef874c',
  O: '#ffb276',
  i: '#dcc38c',
  b: '#684d36',
  B: '#4b392b',
  v: '#947a55',
  V: '#e3c894',
  U: '#b4a98a',
  Y: '#f3e3b7',
  d: '#756953',
  k: '#34443e',
  K: '#293632',
  g: '#49574b',
  G: '#667462',
  q: '#77563e',
  t: '#c69762',
};

function drawHero(c, actor, t, reduced, scale) {
  const { x, y } = actor;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  ellipse(c, 3, -1, 11.5, 3.5, '#162b2bcc');
  path(
    c,
    [
      [1, -0.5],
      [8, -9],
      [12, -11],
      [12, -7],
      [6, 1],
    ],
    '#25373477',
  );
  // An open ivory footing distinguishes the active character from wildlife.
  c.beginPath();
  c.ellipse(0, 0.8, 10.5, 3.2, 0, 0.11 * Math.PI, 0.89 * Math.PI);
  c.strokeStyle = '#f4dab0';
  c.lineWidth = 1;
  c.stroke();
  stroke(
    c,
    [
      [-10, -0.3],
      [-8, -1.4],
    ],
    '#f4dab0',
    0.85,
  );
  stroke(
    c,
    [
      [8, -1.4],
      [10, -0.3],
    ],
    '#f4dab0',
    0.85,
  );
  const vx = typeof actor.facing === 'object' ? actor.facing.x : actor.dx || 0;
  const turn = actor.facing === 'left' || vx < -0.2 ? -1 : 1;
  c.scale(turn, 1);
  const phase = actor.moving && !reduced ? Math.sin(t * 12) : 0;
  const l = Math.round(phase * 2),
    r = -l;
  path(
    c,
    [
      [-5, -7],
      [-1, -7],
      [-2, 0 + l],
      [-6, 0 + l],
    ],
    '#3a352d',
    ink,
  );
  rect(c, -6, -1 + l, 5, 2, '#967453');
  path(
    c,
    [
      [2, -7],
      [6, -7],
      [7, r],
      [2, r],
    ],
    '#413b31',
    ink,
  );
  rect(c, 2, -1 + r, 6, 2, '#b78d63');
  c.translate(0, Math.round(Math.abs(phase)));
  // One continuous keyline keeps the copper coat and black hair separate from the stone.
  portrait.forEach((row, j) => {
    const start = row.search(/[^ ]/),
      end = row.trimEnd().length;
    if (start >= 0)
      rect(c, start - 10, j - 26.6, end - start + 2, 2.2, '#182424');
  });
  portrait.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (dyes[row[i]]) rect(c, i - 9, j - 26, 1.1, 1.1, dyes[row[i]]);
    }
  });
  stroke(
    c,
    [
      [-7, -11],
      [-11, -5],
      [-13, -4],
    ],
    brass,
    1.3,
  );
  stroke(
    c,
    [
      [-11, -5],
      [-14, -6],
    ],
    brass,
    1.1,
  );
  stroke(
    c,
    [
      [-10, -7],
      [-13, -8],
    ],
    brass,
    1.1,
  );
  rect(c, 0, -22, 1, 1, ink);
  c.restore();
}

function drawGrazer(c, t, open) {
  // A segmented, low-slung tidal isopod with a shell lip, two fans of feet and sensory whiskers.
  const wobble = Math.sin(t * 5) * 1.2;
  ellipse(c, 1, 1, 16, 4.5, '#172a2ad0');
  for (let i = 0; i < 5; i++) {
    const x = -9 + i * 4;
    stroke(
      c,
      [
        [x, -2],
        [x - 3, 2],
        [x - 6, 3 + wobble],
      ],
      '#734d37',
      1.8,
    );
    stroke(
      c,
      [
        [x, -2],
        [x + 1, 2],
        [x + 3, 2 - wobble],
      ],
      '#e6ab70',
      1,
    );
  }
  path(
    c,
    [
      [-14, -3],
      [-12, -7],
      [-7, -11],
      [0, -12],
      [7, -11],
      [12, -7],
      [15, -4],
      [11, -2],
      [7, -1],
      [-7, 0],
    ],
    '#31867c',
    '#132a2b',
    1.8,
  );
  path(
    c,
    [
      [-12, -8],
      [-6, -13],
      [-2, -13],
      [1, -15],
      [4, -12],
      [7, -12],
      [10, -9],
      [6, -8],
      [0, -11],
      [-7, -9],
    ],
    '#97d8bd',
    '#214b46',
    0.7,
  );
  for (let i = 0; i < 5; i++) {
    const x = -8 + i * 4;
    stroke(
      c,
      [
        [x, -9 - Math.sin(i * 0.8) * 2],
        [x + 3, -6],
        [x + 4, -3],
      ],
      '#154b4d',
      1.7,
    );
    stroke(
      c,
      [
        [x + 1, -9 - Math.sin(i * 0.8) * 2],
        [x + 4, -6],
      ],
      '#b1d4a9',
      1.15,
    );
  }
  path(
    c,
    [
      [-13, -6],
      [-7, -6],
      [-8, -2],
      [-12, 0],
      [-16, -1],
    ],
    open ? '#ffd486' : '#cc8254',
    ink,
  );
  rect(c, -14, -4, 2, 1.5, '#f2e7bf');
  stroke(
    c,
    [
      [-14, -4],
      [-20, -8],
      [-22, -7],
    ],
    '#be9e6e',
    1,
  );
  stroke(
    c,
    [
      [-13, -2],
      [-18, -1],
      [-21, 1],
    ],
    '#ceb28a',
    1,
  );
}

function drawBellmantle(c, t, open, warning) {
  // Copper diving bell over hinged living valves. Fluting routes the eye down to the mantle opening.
  ellipse(c, 0, 1, 26, 7, '#10262795');
  const lift = open ? 5 : warning ? 2 : 0;
  path(
    c,
    [
      [-25, -3],
      [-21, -9],
      [-8, -12],
      [7, -12],
      [19, -8],
      [26, -3],
      [23, 1],
      [8, 4],
      [-13, 4],
    ],
    '#647366',
    ink,
    1.8,
  );
  path(
    c,
    [
      [-20, -3],
      [-10, -6],
      [9, -6],
      [20, -2],
      [15, 1],
      [-1, 2],
      [-14, 1],
    ],
    open ? '#682f25' : '#544b3a',
    ink,
  );
  if (open || warning) {
    for (let i = 0; i < 11; i++) {
      const x = -16 + i * 3;
      stroke(
        c,
        [
          [x, -4],
          [x - 1, 0],
          [x - 3, 1 + Math.sin(i)],
        ],
        i % 3 === 0 ? '#f4bc71' : '#c98254',
        1.3,
      );
    }
  }
  c.save();
  c.translate(0, -lift);
  path(
    c,
    [
      [-27, -4],
      [-25, -9],
      [-20, -14],
      [-17, -25],
      [-12, -29],
      [-4, -31],
      [0, -33],
      [8, -30],
      [15, -26],
      [18, -18],
      [22, -13],
      [27, -9],
      [29, -5],
      [23, -2],
      [11, -3],
      [2, -6],
      [-11, -5],
      [-20, -3],
    ],
    '#516e5c',
    ink,
    1.9,
  );
  path(
    c,
    [
      [-24, -9],
      [-19, -13],
      [-15, -24],
      [-9, -28],
      [-2, -29],
      [-6, -24],
      [-11, -17],
      [-13, -11],
    ],
    '#8e9470',
  );
  path(
    c,
    [
      [-15, -15],
      [-9, -25],
      [-4, -28],
      [3, -29],
      [1, -23],
      [-4, -16],
    ],
    '#a09b71',
  );
  path(
    c,
    [
      [2, -28],
      [9, -26],
      [14, -19],
      [17, -13],
      [10, -16],
    ],
    '#617d68',
  );
  path(
    c,
    [
      [-23, -9],
      [-12, -11],
      [0, -12],
      [15, -11],
      [26, -7],
      [26, -5],
      [13, -7],
      [0, -8],
      [-13, -7],
      [-25, -5],
    ],
    '#b99b66',
    ink,
    1,
  );
  stroke(
    c,
    [
      [-22, -8],
      [-12, -9],
      [-1, -10],
      [11, -10],
      [22, -7],
    ],
    '#f0c788',
    1.2,
  );
  for (let i = 0; i < 7; i++) {
    const x = -16 + i * 5;
    stroke(
      c,
      [
        [x * 0.61, -25 + Math.abs(i - 3)],
        [x * 0.8, -19],
        [x, -13],
      ],
      i % 2 ? '#7a7051' : '#415f54',
      1,
    );
    rect(c, x, -8.5 + Math.abs(i - 3) * 0.27, 1.3, 1.2, '#453e31');
  }
  ellipse(c, 1, -30, 8, 2.1, '#8e8863', '#383e34');
  c.beginPath();
  c.arc(0, -33, 4.4, Math.PI, TAU);
  c.strokeStyle = ink;
  c.lineWidth = 3.7;
  c.stroke();
  c.strokeStyle = '#c2a06a';
  c.lineWidth = 1.5;
  c.stroke();
  stroke(
    c,
    [
      [-22, 0],
      [-14, -2],
      [-10, -2],
    ],
    '#acb295',
    1.5,
  );
  c.restore();
}

function bench(c, x, y) {
  c.save();
  c.translate(x, y);
  ellipse(c, 0, 1, 15, 4, '#152a2988');
  path(
    c,
    [
      [-12, -9],
      [-9, -9],
      [-10, 2],
      [-13, 2],
    ],
    '#735337',
    ink,
  );
  path(
    c,
    [
      [9, -10],
      [12, -10],
      [13, 2],
      [10, 2],
    ],
    '#816040',
    ink,
  );
  path(
    c,
    [
      [-17, -10],
      [-11, -15],
      [14, -15],
      [18, -10],
      [16, -7],
      [-15, -7],
    ],
    '#956d47',
    ink,
    1.5,
  );
  stroke(
    c,
    [
      [-15, -10],
      [15, -10],
    ],
    '#e8b278',
    1.4,
  );
  stroke(
    c,
    [
      [-9, -12],
      [13, -12],
    ],
    '#695039',
    1,
  );
  path(
    c,
    [
      [-8, -13],
      [-9, -16],
      [-5, -17],
      [-1, -16],
      [3, -17],
      [2, -15],
      [-1, -14],
      [-3, -12],
    ],
    '#aeb8a6',
    ink,
  );
  stroke(
    c,
    [
      [7, -12],
      [11, -17],
      [13, -17],
    ],
    brass,
    1.5,
  );
  ellipse(c, 11, -20, 3.1, 1.7, '#c59658', ink, 0.8);
  rect(c, 8, -26, 6, 6, '#b58952');
  rect(c, 9, -25, 4, 4, '#f9d989');
  path(
    c,
    [
      [7, -26],
      [10, -29],
      [13, -29],
      [15, -26],
    ],
    '#694e39',
    ink,
    0.6,
  );
  c.restore();
}

function gate(c, x, y, open) {
  c.save();
  c.translate(x, y);
  for (const sx of [-21, 16]) {
    rect(c, sx, -23, 6, 23, '#475c52');
    rect(c, sx, -23, 2, 23, '#a6aa8c');
    rect(c, sx - 2, -25, 10, 4, '#acaf90');
    rect(c, sx - 1, -3, 9, 4, '#68796a');
  }
  if (!open) {
    for (let i = 0; i < 6; i++) {
      const yy = -16 + i * 3;
      rect(c, -15, yy, 31, 3, i % 2 ? '#65583f' : '#876f4d');
      rect(c, -15, yy, 31, 0.7, '#c59a65');
    }
    for (const xx of [-12, 10]) rect(c, xx, -16, 2, 18, '#3d4d42');
  } else {
    rect(c, -15, -20, 31, 5, '#aa8a59');
    rect(c, -15, -16, 31, 1, '#e8c38b');
    for (const xx of [-14, 12])
      stroke(
        c,
        [
          [xx, -23],
          [xx, -17],
        ],
        '#a18f64',
        1,
      );
  }
  rect(c, -23, -25, 47, 3, '#6e7763');
  stroke(
    c,
    [
      [-23, -25],
      [23, -25],
    ],
    '#d3c9a0',
    1.2,
  );
  stroke(
    c,
    [
      [0, -26],
      [0, -33],
    ],
    '#a58d61',
    2,
  );
  ellipse(c, 0, -32, 6, 5, null, ink, 3);
  ellipse(c, 0, -32, 6, 5, null, '#daab6e', 1.2);
  stroke(
    c,
    [
      [-5, -32],
      [5, -32],
    ],
    '#b89864',
    0.9,
  );
  stroke(
    c,
    [
      [0, -36],
      [0, -28],
    ],
    '#b89864',
    0.9,
  );
  c.restore();
}

function lantern(c, x, y) {
  rect(c, x - 2, y - 9, 3, 9, '#405047');
  rect(c, x - 3, y - 16, 5, 7, '#9b8e66');
  rect(c, x - 2, y - 15, 3, 4, '#ffdc8c');
  path(
    c,
    [
      [x - 4, y - 16],
      [x - 1, y - 20],
      [x + 3, y - 16],
    ],
    '#6a654e',
    ink,
    0.7,
  );
  rect(c, x - 4, y - 10, 7, 2, '#6b6c50');
}

function reeds(c, x, y, count, rng) {
  for (let i = 0; i < count; i++) {
    const dx = (rng() - 0.5) * 10,
      h = 3 + rng() * 7;
    stroke(
      c,
      [
        [x + dx, y],
        [x + dx - 1, y - h * 0.7],
        [x + dx + (rng() - 0.55) * 5, y - h],
      ],
      i % 2 ? '#9d9b62' : '#71825e',
      0.8,
    );
  }
}

function water(c, x, y, w, h, rng) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#092e38');
  g.addColorStop(0.46, '#17626b');
  g.addColorStop(1, '#143f4a');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 62; i++) {
    const u = x + rng() * w,
      v = y + rng() * h,
      l = 2 + rng() * 12;
    stroke(
      c,
      [
        [u, v],
        [u + l * 0.36, v - 0.5],
        [u + l * 0.73, v + 0.65],
        [u + l, v],
      ],
      i % 5 === 0 ? '#95b5a16a' : '#5c8f8492',
      i % 11 === 0 ? 1.1 : 0.55,
    );
  }
}

function stone(c, x, y, w, h, rng) {
  const colors = [
    '#858977',
    '#898c78',
    '#94947e',
    '#7f8878',
    '#9a9980',
    '#7f8979',
    '#90907b',
    '#858a77',
  ];
  rect(c, x, y, w, h, '#707969');
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  const row = 9;
  for (let iy = 0; iy < h + row; iy += row) {
    let ix = (iy / row) % 2 ? -13 : 0;
    while (ix < w) {
      const nw = 16 + Math.floor(rng() * 15),
        bx = x + ix,
        by = y + iy,
        n = rng() * 0.9;
      path(
        c,
        [
          [bx + 1, by + 1],
          [bx + nw - 2, by + 0.6],
          [bx + nw - 0.5, by + 1 + n],
          [bx + nw - 1, by + row - 1],
          [bx + 2, by + row - 0.6],
          [bx, by + row - 1.5],
        ],
        colors[Math.floor(rng() * colors.length)],
      );
      stroke(
        c,
        [
          [bx + 1, by + 2],
          [bx + 3, by + 1.2],
          [bx + nw - 4, by + 1],
        ],
        '#b3b39775',
        0.7,
      );
      if (rng() > 0.45) {
        const xx = bx + 4 + rng() * (nw - 8),
          yy = by + 3 + rng() * 3;
        stroke(
          c,
          [
            [xx, yy],
            [xx + 3, yy - 0.4],
            [xx + 4, yy + 1],
          ],
          '#34483d50',
          0.6,
        );
      }
      ix += nw;
    }
  }
  c.restore();
}

function curb(c, x, y, w, h) {
  if (w > h) {
    rect(c, x, y, w, h, '#354b44');
    rect(c, x, y, w, 2, '#a5a88b');
    rect(c, x, y + 2, w, Math.max(1, h - 3), '#77836b');
    for (let i = 8; i < w; i += 15) rect(c, x + i, y, 1, h, '#45574c');
  } else {
    rect(c, x, y, w, h, '#354b44');
    rect(c, x, y, 2, h, '#acb095');
    rect(c, x + 2, y, Math.max(1, w - 3), h, '#80886e');
    for (let i = 8; i < h; i += 12) rect(c, x, y + i, w, 1, '#526355');
  }
}

function drawWall(c, x, y, w, h, rng) {
  rect(c, x, y, w, h, '#364c47');
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let yy = 0; yy < h + 7; yy += 7) {
    for (let xx = yy % 2 ? -9 : 0; xx < w; xx += 18) {
      const lit = Math.floor(rng() * 4);
      rect(
        c,
        x + xx + 0.8,
        y + yy + 0.6,
        17,
        5.8,
        ['#51635a', '#596a5e', '#647365', '#5d6e62'][lit],
      );
      stroke(
        c,
        [
          [x + xx + 1, y + yy + 1],
          [x + xx + 15, y + yy + 1],
        ],
        '#91a18b66',
        0.8,
      );
    }
  }
  c.restore();
  curb(c, x - 1, y - 2, w + 2, 4);
}

function arch(c, cx, y, w, h) {
  const left = cx - w / 2,
    top = y - h,
    a = w * 0.43;
  c.save();
  c.beginPath();
  c.rect(left - 2, top - 2, w + 4, h + 2);
  c.clip();
  c.fillStyle = '#162d2d';
  c.beginPath();
  c.arc(cx, top + a + 3, a, Math.PI, TAU);
  c.lineTo(cx + a, y);
  c.lineTo(cx - a, y);
  c.fill();
  for (let i = 0; i < 8; i++) {
    const p = Math.PI + (i * Math.PI) / 8,
      q = p + Math.PI / 8 - 0.012,
      r = a + 2.2;
    const pt = (angle, rad) => [
      cx + Math.cos(angle) * rad,
      top + a + 3 + Math.sin(angle) * rad,
    ];
    path(
      c,
      [pt(p, r), pt(q, r), pt(q, a - 2), pt(p, a - 2)],
      i % 2 ? '#989780' : '#b0a68b',
      ink,
      0.45,
    );
  }
  rect(c, left + 1, y - h + a + 3, 3, h - a, '#88907c');
  rect(c, cx + a - 1, top + a + 3, 3, h - a, '#89927c');
  for (let i = -1; i <= 1; i++)
    rect(c, cx + i * 4, top + 8 + Math.abs(i), 1.4, h - 7, '#53695c');
  stroke(
    c,
    [
      [cx - a + 2, y - 3],
      [cx + a - 2, y - 3],
    ],
    '#8aab91',
    0.9,
  );
  c.restore();
}

function wheel(c, x, y, angle = 0) {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.78);
  ellipse(c, 0, 0, 11, 11, null, ink, 4);
  ellipse(c, 0, 0, 11, 11, null, '#c49d64', 1.8);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + angle;
    stroke(
      c,
      [
        [0, 0],
        [Math.cos(a) * 10, Math.sin(a) * 10],
      ],
      i % 2 ? '#a88757' : '#d4b278',
      1.3,
    );
  }
  ellipse(c, 0, 0, 2.4, 2.4, '#f1c978', ink, 0.9);
  c.restore();
}

function core(c, x, y, t, reduced) {
  const bob = reduced ? 0 : Math.sin(t * 2.4) * 1.5;
  c.save();
  c.translate(x, y + bob);
  ellipse(c, 0, 2 - bob, 5, 1.8, '#162b2a78');
  path(
    c,
    [
      [-5, -4],
      [-2, -9],
      [3, -10],
      [6, -5],
      [2, 0],
      [-2, 0],
    ],
    '#d8b26d',
    ink,
    1.1,
  );
  path(
    c,
    [
      [-2, -8],
      [1, -8],
      [1, -2],
      [-2, -3],
    ],
    '#fff2bc',
  );
  path(
    c,
    [
      [2, -8],
      [4, -5],
      [1, -2],
    ],
    '#78c0b0',
  );
  c.restore();
}

function cue(c, x, y, r, progress, action) {
  const alpha = action ? '#cbe5b5' : '#f6b883';
  c.save();
  c.setLineDash(action ? [] : [5, 3]);
  ellipse(c, x, y, r, r, action ? '#a4dec511' : '#f9974517', ink, 2.8);
  ellipse(c, x, y, r, r, null, alpha, 1.65);
  c.setLineDash([]);
  if (!action) {
    const height = 4 + progress * 4;
    for (const sign of [-1, 1]) {
      stroke(
        c,
        [
          [x + sign * (r + height), y - 2],
          [x + sign * (r + 3), y],
          [x + sign * (r + height), y + 2],
        ],
        alpha,
        1.5,
      );
    }
  }
  c.restore();
}

function shellBed(c, x, y, rng) {
  // Old shell marks in exposed silt, a trace of the creature before the encounter.
  c.save();
  c.translate(x, y);
  c.rotate(-0.28);
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.ellipse(-4 + i * 2, 0, 5 + i * 1.4, 2 + i * 0.6, 0, 0.56, 3.72);
    c.strokeStyle = i % 2 ? '#a6a98a90' : '#43574c77';
    c.lineWidth = 0.8;
    c.stroke();
  }
  for (let i = 0; i < 9; i++)
    rect(c, -10 + rng() * 22, -4 + rng() * 9, 1.2, 0.9, '#c2c3a270');
  c.restore();
}

function mooring(c, x, y) {
  ellipse(c, x, y + 1, 4, 1.7, '#344a42');
  rect(c, x - 2.4, y - 5, 4.8, 5, '#775f42');
  ellipse(c, x, y - 5.1, 3.1, 1.25, '#d6b37b', ink, 0.65);
  stroke(
    c,
    [
      [x - 2.5, y - 2],
      [x + 2, y - 1.6],
    ],
    '#c2a071',
    0.9,
  );
}

function waterMark(c, x, y, t, scale) {
  // Water flows across the instrument only. Threat cues are discrete shapes and remain in reduced motion.
  const ph = t * 0.8;
  for (let j = 0; j < 3; j++) {
    const a = Math.sin(ph + j * 0.9),
      dx = j * 5,
      dy = j * 3;
    stroke(
      c,
      [
        [x + dx, y + dy],
        [x + dx + 4 * scale, y + dy - a],
        [x + dx + 10 * scale, y + dy + 0.8 * a],
        [x + dx + 14 * scale, y + dy],
      ],
      '#b1d4b980',
      0.7,
    );
  }
}

function waterworks(c, p, rng, index) {
  // Hydraulic archaeology occupies the water, so the playable bank stays readable.
  const cx = p.x + p.w * (index % 2 ? 0.68 : 0.34),
    y = p.y + 3;
  c.save();
  c.beginPath();
  c.rect(p.x + 3, p.y + 2, p.w - 6, p.h - 5);
  c.clip();
  drawWall(c, p.x, y - 5, p.w, 16, rng);
  arch(c, cx, y + 10, 23, 17);
  if (index % 3 === 1) {
    // Keeper's valve wheel is built into the far retaining wall.
    const wx = p.x + p.w * 0.4;
    rect(c, wx - 7, y + 3, 14, 16, '#556658');
    rect(c, wx - 6, y + 4, 2, 14, '#89917a');
    wheel(c, wx, y + 11, 0.28);
    stroke(
      c,
      [
        [wx - 1, y + 18],
        [wx - 1, y + 36],
      ],
      '#b0a87b',
      1,
    );
    ellipse(c, wx - 1, y + 40, 5, 1.2, null, '#7d9b86', 0.9);
  }
  if (index % 3 === 2) {
    // The lower pool retains a fallen timber landing with algae on its cross tie.
    const xx = p.x + p.w * 0.43,
      yy = y + Math.min(p.h * 0.54, 29);
    for (let j = 0; j < 4; j++) {
      path(
        c,
        [
          [xx + j * 3 - 9, yy],
          [xx + j * 3 - 7, yy - 1],
          [xx + j * 3 + 4, yy + 13],
          [xx + j * 3 + 2, yy + 14],
        ],
        j % 2 ? '#80775b' : '#6a7158',
        ink,
        0.5,
      );
    }
    stroke(
      c,
      [
        [xx - 6, yy + 6],
        [xx + 7, yy + 2],
      ],
      '#a09a72',
      2.7,
    );
    stroke(
      c,
      [
        [xx - 4, yy + 4],
        [xx + 5, yy + 2],
      ],
      '#c8af77',
      0.7,
    );
  }
  const bleed = c.createLinearGradient(0, y + 7, 0, y + 43);
  bleed.addColorStop(0, '#b6d3b68a');
  bleed.addColorStop(0.32, '#87bca383');
  bleed.addColorStop(1, '#6aa18b05');
  path(
    c,
    [
      [cx - 6, y + 7],
      [cx + 5, y + 7],
      [cx + 10, y + 26],
      [cx + 5, y + 38],
      [cx - 7, y + 43],
      [cx - 12, y + 27],
    ],
    bleed,
  );
  for (let i = 0; i < 20; i++) {
    const xx = cx + (rng() - 0.5) * 13,
      yy = y + 9 + rng() * 10;
    stroke(
      c,
      [
        [xx, yy],
        [xx - 0.6, yy + 2],
        [xx - 2, yy + 4],
      ],
      i % 4 ? '#c1d7b999' : '#678d79',
      0.8,
    );
  }
  for (let i = 0; i < 5; i++) {
    const yy = y + 21 + i * 2.3;
    c.beginPath();
    c.ellipse(
      cx,
      yy,
      4 + i * 2.2,
      1.3 + i * 0.7,
      0,
      0.07 * Math.PI,
      0.91 * Math.PI,
    );
    c.strokeStyle = i % 2 ? '#90b69f' : '#c4d6b4';
    c.lineWidth = 0.7;
    c.stroke();
  }
  // A segmented, oxidized feed pipe gives scale to the canal wall.
  const px = p.x + (index % 2 ? p.w - 9 : 9),
    len = Math.min(55, p.h * 0.48);
  stroke(
    c,
    [
      [px, y + 3],
      [px, y + len - 4],
      [px + 4, y + len],
    ],
    '#18363a',
    5,
  );
  stroke(
    c,
    [
      [px - 1, y + 3],
      [px - 1, y + len - 4],
      [px + 3, y + len],
    ],
    '#887953',
    3.6,
  );
  stroke(
    c,
    [
      [px - 2, y + 4],
      [px - 2, y + len - 5],
    ],
    '#c7a675',
    0.85,
  );
  for (let k = 12; k < len - 4; k += 12) {
    rect(c, px - 4, y + k, 6.5, 2.1, '#3c4b3f');
    rect(c, px - 4, y + k, 6.5, 0.65, '#af9c70');
  }
  c.restore();
}

function renderHabitat(c, width, height, pools) {
  const rng = seededRandom(982471);
  stone(c, 0, 0, width, height, rng);
  // Tributaries expose the impounded water depth. Their bounds come from the game's collision map.
  for (const [poolIndex, p] of pools.entries()) {
    c.save();
    c.beginPath();
    c.rect(p.x, p.y, p.w, p.h);
    c.clip();
    water(c, p.x, p.y, p.w, p.h, rng);
    const reflection = c.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
    reflection.addColorStop(0, '#102e3390');
    reflection.addColorStop(0.48, '#628a7540');
    reflection.addColorStop(0.54, '#c4cb974a');
    reflection.addColorStop(0.68, '#234c480e');
    reflection.addColorStop(1, '#153c3955');
    c.fillStyle = reflection;
    c.fillRect(p.x, p.y, p.w, p.h);
    for (let j = 0; j < Math.floor((p.w * p.h) / 180); j++) {
      const x = p.x + rng() * p.w,
        y = p.y + rng() * p.h;
      stroke(
        c,
        [
          [x, y],
          [x + 3, y - 0.65],
          [x + 7, y - 0.35],
        ],
        '#d8d7a750',
        0.65,
      );
    }
    const recess = c.createLinearGradient(
      0,
      p.y,
      0,
      p.y + Math.min(19, p.h * 0.35),
    );
    recess.addColorStop(0, '#182d31df');
    recess.addColorStop(1, '#203d3900');
    c.fillStyle = recess;
    c.fillRect(p.x, p.y, p.w, Math.min(19, p.h * 0.35));
    for (let n = 0; n < p.w; n += 10) {
      const fall = 2 + rng() * 5;
      rect(c, p.x + n, p.y + 3, 0.7, fall, '#9ea98c99');
    }
    c.restore();
    if (p.w > 38 && p.h > 40) waterworks(c, p, rng, poolIndex);
    curb(c, p.x, p.y, p.w, 3);
    curb(c, p.x, p.y + p.h - 3, p.w, 3);
    curb(c, p.x, p.y, 3, p.h);
    curb(c, p.x + p.w - 3, p.y, 3, p.h);
    for (let j = 0; j < Math.max(1, Math.floor((p.w + p.h) / 55)); j++) {
      const x = p.x + 2 + rng() * (p.w - 4),
        y = j % 2 ? p.y + 3 : p.y + p.h - 1;
      reeds(c, x, y, 6, rng);
    }
    if (p.w > 22 && p.h > 20) {
      mooring(c, p.x + 7, p.y + p.h - 3);
      mooring(c, p.x + p.w - 7, p.y + 2);
    }
  }
  // Raking daylight from the open intake. Its broad shadows unify the stone and water.
  c.save();
  const sun = c.createLinearGradient(0, 0, width * 0.95, height * 0.85);
  sun.addColorStop(0, '#101f30a3');
  sun.addColorStop(0.16, '#122d3566');
  sun.addColorStop(0.26, '#efd69d33');
  sun.addColorStop(0.42, '#ffe9ae54');
  sun.addColorStop(0.52, '#f0d89a18');
  sun.addColorStop(0.57, '#1b363c30');
  sun.addColorStop(1, '#14293376');
  c.fillStyle = sun;
  c.fillRect(0, 0, width, height);
  c.restore();
}

function topWorks(c, width, rng) {
  // Carved openings occupy the edge of the playfield; a line of lanterns describes the old intake.
  const h = 13;
  drawWall(c, 0, 0, width, h, rng);
  for (let i = 19; i < width; i += 38) {
    arch(c, i, h - 1, 15, h + 2);
    if ((i - 19) % 76 === 0) {
      rect(c, i + 13, 2, 5, h, '#647363');
      rect(c, i + 13, 2, 1.5, h, '#a1a58a');
    }
  }
}

function puddle(c, x, y, rng) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.18);
  path(
    c,
    [
      [-9, 1],
      [-6, -1],
      [-1, -1],
      [5, -2],
      [9, -1],
      [4, 1],
      [-3, 2],
    ],
    '#57786a',
  );
  stroke(
    c,
    [
      [-7, 1],
      [-3, 0.2],
      [1, 0.3],
    ],
    '#d0c8a67d',
    0.6,
  );
  if (rng() > 0.4)
    stroke(
      c,
      [
        [1, -1],
        [5, -1.4],
      ],
      '#ccd0a55e',
      0.5,
    );
  c.restore();
}

const habitatCache = new WeakMap();

function battlefield(c, map) {
  let cached = habitatCache.get(c);
  if (cached?.map === map) return cached.surface;
  const { width, height, pools } = map;
  const surface = document.createElement('canvas');
  surface.width = Math.round(width * 2);
  surface.height = Math.round(height * 2);
  const bg = surface.getContext('2d');
  bg.scale(surface.width / width, surface.height / height);
  const rng = seededRandom(157);
  renderHabitat(bg, width, height, pools);
  const onStone = (x, y) =>
    pools.every(
      (p) =>
        x < p.x - 7 || x > p.x + p.w + 7 || y < p.y - 4 || y > p.y + p.h + 4,
    );
  for (let i = 0; i < 40; i++) {
    const x = 6 + rng() * (width - 12),
      y = 15 + rng() * (height - 19);
    if (onStone(x, y)) i % 3 ? puddle(bg, x, y, rng) : shellBed(bg, x, y, rng);
  }
  // Remnants of the old tide line and shell beds follow the actual banks.
  for (const p of pools) {
    if (p.w < 18 || p.h < 24) continue;
    const bank = p.x > width * 0.5 ? p.x - 4 : p.x + p.w + 4;
    for (let i = 8; i < p.h - 6; i += 7) {
      const wd = 2 + rng() * 5;
      stroke(
        bg,
        [
          [bank, p.y + i],
          [bank + (p.x > width * 0.5 ? -wd : wd), p.y + i - 1],
        ],
        i % 4 ? '#b6af8b' : '#ede1ba',
        0.85,
      );
      if (i % 3 === 0) reeds(bg, bank, p.y + i, 5, rng);
    }
    const depth = bg.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
    depth.addColorStop(0, '#132e3080');
    depth.addColorStop(0.15, '#1a333500');
    depth.addColorStop(0.8, '#56776a18');
    depth.addColorStop(1, '#182e3266');
    bg.fillStyle = depth;
    bg.fillRect(p.x + 3, p.y + 3, p.w - 6, p.h - 6);
  }
  // A surveyor's compass cast in the approach stones points toward the gate.
  const mx = width * 0.51,
    my = height * 0.52;
  bg.save();
  bg.translate(mx, my);
  ellipse(bg, 0, 0, 19, 12, null, '#5e665141', 1.15);
  ellipse(bg, 0, 0, 16, 10, null, '#f0dfae81', 0.8);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    stroke(
      bg,
      [
        [Math.cos(a) * 15, Math.sin(a) * 9],
        [Math.cos(a) * 18, Math.sin(a) * 11.5],
      ],
      '#606c566e',
      1,
    );
  }
  path(
    bg,
    [
      [0, -13],
      [3, 0],
      [0, 4],
      [-3, 0],
    ],
    '#d8c6937d',
    '#69745c80',
    0.65,
  );
  path(
    bg,
    [
      [0, 4],
      [3, 0],
      [0, 12],
    ],
    '#606d5685',
  );
  bg.restore();
  for (const [x, y] of [
    [width * 0.36, height * 0.72],
    [width * 0.44, height * 0.61],
    [width * 0.52, height * 0.38],
  ]) {
    stroke(
      bg,
      [
        [x - 4, y + 2],
        [x, y - 2],
        [x + 4, y + 2],
      ],
      '#decda390',
      1.15,
    );
    stroke(
      bg,
      [
        [x - 2, y + 3],
        [x, y + 1],
        [x + 2, y + 3],
      ],
      '#726e5890',
      0.85,
    );
  }
  // Shadows cast by the intake piers connect the facade to the floor plane.
  for (let x = -12; x < width; x += 76) {
    path(
      bg,
      [
        [x, 11],
        [x + 11, 11],
        [x + 36, 45],
        [x + 29, 44],
      ],
      '#18333835',
    );
  }
  topWorks(bg, width, rng);
  lantern(bg, 9, 21);
  lantern(bg, width - 9, 21);
  const shade = bg.createRadialGradient(
    width * 0.45,
    height * 0.44,
    Math.min(width, height) * 0.23,
    width * 0.49,
    height * 0.46,
    Math.max(width, height) * 0.69,
  );
  shade.addColorStop(0, '#10282b00');
  shade.addColorStop(1, '#101f2466');
  bg.fillStyle = shade;
  bg.fillRect(0, 0, width, height);
  habitatCache.set(c, { map, surface });
  return surface;
}

// The heron's folded bill forms a hook before it lifts. The skate's cream seam
// stays on its anatomical west edge, matching the protected and exposed sides.
function drawHeron(c, open) {
  ellipse(c, 0, 1, 15, 3, '#142c2b99');
  stroke(
    c,
    [
      [-5, -8],
      [-7, -1],
      [-11, 1],
    ],
    brass,
    1.5,
  );
  stroke(
    c,
    [
      [2, -9],
      [4, -1],
      [8, 1],
    ],
    brass,
    1.5,
  );
  path(
    c,
    [
      [-17, -11],
      [-6, -17],
      [4, -18],
      [9, -13],
      [4, -7],
      [-6, -7],
    ],
    '#859d96',
    ink,
    1.1,
  );
  path(
    c,
    [
      [-17, -11],
      [-7, -16],
      [1, -16],
      [-4, -11],
    ],
    '#d4ceaa',
    ink,
    0.8,
  );
  const headY = open ? -30 : -16;
  stroke(
    c,
    [
      [5, -13],
      [10, -22],
      [13, headY],
    ],
    '#d9d8bd',
    3,
  );
  ellipse(c, 13, headY, 3, 2.3, '#b4c9b6', ink);
  path(
    c,
    [
      [15, headY - 1],
      [open ? 19 : 25, open ? -45 : -14],
      [16, headY + 1],
    ],
    brass,
    ink,
    0.6,
  );
  rect(c, 13, headY - 1, 1.4, 1.4, ink);
}

function drawSkate(c, t, open) {
  const fin = 2 * Math.sin(t * 3);
  ellipse(c, 0, 1, 18, 4, '#142c2b99');
  stroke(
    c,
    [
      [-9, -6],
      [-17, -4],
      [-23, -7 + fin],
      [-29, -6 + fin],
    ],
    '#d9c8a0',
    1.4,
  );
  path(
    c,
    [
      [-15, -7],
      [-8, -16 - fin],
      [-7, -11],
      [5, -9],
      [14, -8],
      [18, -6],
      [7, -3],
      [-6, 3 + fin],
      [-9, 0],
    ],
    '#93645f',
    ink,
    1.4,
  );
  path(
    c,
    [
      [-11, -6],
      [0, -10],
      [13, -8],
      [17, -6],
      [5, -6],
      [-3, -3],
    ],
    '#c98b70',
    ink,
    0.7,
  );
  stroke(
    c,
    [
      [-8, -12],
      [-11, -7],
      [-6, -1],
    ],
    open ? '#efffd3' : '#eee1b2',
    1.7,
  );
  rect(c, 11, -8, 2, 1.5, ink);
}

function showEnemy(c, foe, t, reduced) {
  if (foe.hp <= 0) return;
  const x = foe.x,
    y = foe.y;
  const boss = foe.type === 'bellmantle';
  const warning = foe.state === 'telegraph';
  const vulnerable = foe.state === 'open';
  const scale = foe.scale || (boss ? 1.46 : 1.48);
  const radius = foe.wakeRadius ?? (boss ? 30 : 19) * scale;
  if (warning || vulnerable)
    cue(c, x, y + 1, radius, foe.progress || 0, vulnerable);
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  if (boss) drawBellmantle(c, reduced ? 0 : t, vulnerable, warning);
  else if (foe.type === 'heron') drawHeron(c, vulnerable);
  else if (foe.type === 'skate') drawSkate(c, reduced ? 0 : t, vulnerable);
  else drawGrazer(c, reduced ? 0 : t, vulnerable);
  c.restore();
}

function stageDraw(c, model, time, reduced) {
  const { map, hero, enemies } = model,
    { width, height, pools } = map;
  c.save();
  c.setTransform(c.canvas.width / width, 0, 0, c.canvas.height / height, 0, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.drawImage(battlefield(c, map), 0, 0, width, height);
  for (const p of pools) {
    if (p.w > 18 && p.h > 10) {
      c.save();
      c.beginPath();
      c.rect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      c.clip();
      waterMark(c, p.x + p.w * 0.27, p.y + p.h * 0.45, reduced ? 0 : time, 0.8);
      c.restore();
    }
  }
  const objects = [];
  if (map.exit)
    objects.push({
      y: map.exit.y,
      draw: () => gate(c, map.exit.x, map.exit.y, model.gateOpen),
    });
  if (map.bench)
    objects.push({
      y: map.bench.y,
      draw: () => bench(c, map.bench.x, map.bench.y),
    });
  if (map.wheel)
    objects.push({
      y: map.wheel.y,
      draw: () => wheel(c, map.wheel.x, map.wheel.y, model.gateOpen ? 0.6 : 0),
    });
  if (model.loot)
    objects.push({
      y: model.loot.y,
      draw: () => core(c, model.loot.x, model.loot.y, time, reduced),
    });
  enemies.forEach((foe) =>
    objects.push({ y: foe.y, draw: () => showEnemy(c, foe, time, reduced) }),
  );
  objects.push({
    y: hero.y,
    draw: () => drawHero(c, hero, time, reduced, model.heroScale || 1),
  });
  objects.sort((a, b) => a.y - b.y);
  objects.forEach((item) => item.draw());
  c.restore();
}

/** Shared walkable-space contract. All positions are in the intrinsic room coordinate system. */
export const ROOM = Object.freeze({
  width: 320,
  height: 384,
  pools: [
    { x: 0, y: 85, w: 106, h: 156 },
    { x: 220, y: 40, w: 100, h: 118 },
    { x: 242, y: 235, w: 78, h: 94 },
  ],
  spawn: { x: 78, y: 323 },
  grazer: { x: 142, y: 260 },
  heron: { x: 200, y: 225 },
  skate: { x: 163, y: 177 },
  bellmantle: { x: 157, y: 109 },
  bench: { x: 203, y: 306 },
  exit: { x: 160, y: 42 },
});

/** Render one simulation frame. The caller owns timing, input, saves, collision, and DOM announcements. */
export function drawScene(c, model, options = {}) {
  const map = model.map || ROOM;
  const time = Number.isFinite(options.time) ? options.time : 0;
  const reduced = Boolean(options.reducedMotion);
  stageDraw(c, { map, heroScale: 1.62, ...model }, time, reduced);
  if (!model.effects?.length) return;
  c.save();
  c.setTransform(
    c.canvas.width / map.width,
    0,
    0,
    c.canvas.height / map.height,
    0,
    0,
  );
  for (const e of model.effects) {
    const fraction = Math.max(0, Math.min(1, e.progress ?? 0));
    const r = e.radius || 22;
    c.globalAlpha = reduced ? 1 : Math.max(0.12, 1 - fraction);
    if (e.type === 'pulse') {
      ellipse(
        c,
        e.x,
        e.y - 2,
        r * (reduced ? 0.85 : 0.3 + 0.7 * fraction),
        r * 0.52 * (reduced ? 0.85 : 0.3 + 0.7 * fraction),
        null,
        '#d0f5d4',
        2.2,
      );
    } else if (e.type === 'brace') {
      ellipse(c, e.x, e.y - 7, 12, 15, null, '#f6d894', 2);
    } else if (e.type === 'hit') {
      const y = e.y - 8;
      stroke(
        c,
        [
          [e.x - 6, y - 6],
          [e.x - 2, y - 1],
          [e.x - 5, y + 2],
        ],
        '#ffdf99',
        2,
      );
      stroke(
        c,
        [
          [e.x + 6, y - 3],
          [e.x + 2, y],
          [e.x + 4, y + 4],
        ],
        '#fff1c4',
        2,
      );
    }
  }
  c.restore();
}
