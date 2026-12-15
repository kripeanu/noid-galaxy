// Hull coordinates: +x nose, +y starboard, +z dorsal.
// Project the solid panels, edge seams and independently articulated engine pods.
const liveries = [
  ["Aurora", "#66ffda", "#126b72"],
  ["Solar", "#ffb04c", "#8d361d"],
  ["Ion", "#82c7ff", "#315ffc"],
  ["Orchid", "#df98ff", "#793ccc"],
  ["Nova", "#ff7580", "#a71946"],
];
const vector = (a, b) => a.map((v, i) => v - b[i]),
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
function model(x, y, scale, yaw, elev, spin, power, deploy, detail) {
  let [_, accent, trim] = liveries[paint],
    C = cos(yaw),
    D = sin(yaw),
    E = cos(elev),
    F = sin(elev);
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.scale(scale, scale);
  c.lineJoin = "round";
  const project = ([x, y, z]) => {
    let u = C * x + D * y,
      v = -D * x + C * y;
    return [u, v * F - z * E, v * E + z * F];
  };
  let faces = [],
    eng = [];
  function face(points, col, bias = 0, lit = false) {
    let p = points.map(project),
      n = cross(vector(p[1], p[0]), vector(p[2], p[0])),
      m = hypot(...n) || 1;
    let l = ((n[0] * 0.06 - n[1] * 0.83 + n[2] * 0.57) * Math.sign(n[2])) / m;
    faces.push({
      p,
      col,
      z: p.reduce((s, k) => s + k[2], 0) / p.length + bias,
      l: lit ? 1 : l,
      lit,
    });
  }
  const steel = "#859da9",
    dark = "#193047",
    shell = "#dce8ea",
    gray = "#466076",
    gap = "#071525";
  function solid(coords, bottom, top, col, side = dark, bias = 0) {
    let a = coords.map(([i, j]) => [i, j, top]),
      b = coords.map(([i, j]) => [i, j, bottom]);
    for (let i = 0; i < a.length; i++) {
      let j = (i + 1) % a.length;
      face([a[i], a[j], b[j], b[i]], side, bias);
    }
    face(a, col, bias + 1);
  }
  function section(rows, cols, offset = 0, y = 0) {
    let pts = rows.map(([x, r, h, z]) =>
      Array.from({ length: 8 }, (_, i) => [
        x,
        y + r * cos((i * PI) / 4 + PI / 8),
        z + h * sin((i * PI) / 4 + PI / 8),
      ]),
    );
    for (let i = 1; i < pts.length; i++)
      for (let j = 0; j < 8; j++) {
        let k = (j + 1) % 8;
        face(
          [pts[i - 1][j], pts[i - 1][k], pts[i][k], pts[i][j]],
          Array.isArray(cols[i - 1]) ? cols[i - 1][j] : cols[i - 1],
          offset,
        );
      }
    face(pts[0], gap, offset);
    face(pts.at(-1), steel, offset);
  }
  let podY = 46 + deploy * 10;
  for (let side of [-1, 1]) {
    const pts = (p) => p.map(([x, y]) => [x, side * y]),
      wing = (v, h, b, col, sideCol, vv) =>
        solid(pts(v), h, b, col, sideCol, vv);
    wing(
      [
        [51, 12],
        [-38, 67],
        [-86, 77],
        [-69, 23],
        [-32, 10],
      ],
      -9,
      -3,
      gray,
      gap,
      -6,
    );
    wing(
      [
        [39, 19],
        [-36, 65],
        [-74, 72],
        [-46, 34],
      ],
      -3,
      1,
      shell,
      dark,
      -2,
    );
    wing(
      [
        [-25, 58],
        [-48, 73],
        [-86, 79],
        [-70, 64],
      ],
      0,
      3,
      trim,
      dark,
      1,
    );
    wing(
      [
        [-6, 39],
        [-44, 64],
        [-66, 69],
        [-29, 43],
      ],
      1,
      2,
      gray,
      gap,
      2,
    );
    wing(
      [
        [-42, 65],
        [-74, 75],
        [-67, 71],
      ],
      2,
      3,
      accent,
      trim,
      3,
    );
    wing(
      [
        [-75, 76],
        [-92, 82],
        [-88, 77],
        [-70, 71],
      ],
      -4,
      5,
      steel,
    );
    wing(
      [
        [75, 7],
        [22, 30],
        [-37, 39],
        [-24, 17],
      ],
      -5,
      5,
      dark,
      gap,
      -3,
    );
    wing(
      [
        [68, 11],
        [18, 30],
        [-9, 32],
        [32, 16],
      ],
      4,
      8,
      shell,
      gray,
      2,
    );
    wing(
      [
        [46, 16],
        [19, 27],
        [8, 27],
        [22, 22],
      ],
      8,
      9,
      trim,
      gray,
      3,
    );
    const q = side * podY;
    section(
      [
        [-85, 9, 9, 1],
        [-78, 12, 12, 1],
        [-65, 10, 11, 1],
        [-60, 14, 13, 1],
        [-29, 15, 14, 2],
        [2, 12, 11, 1],
        [30, 3, 4, -1],
        [35, 1, 1, -1],
      ],
      [
        dark,
        gray,
        trim,
        [steel, shell, shell, steel, dark, gray, dark, steel],
        [dark, trim, shell, steel, dark, dark, dark, dark],
        shell,
        dark,
      ],
      0,
      q,
    );
    for (let j = 0; j < (detail ? 5 : 2); j++) {
      let a = -77 + j * 4.5;
      section(
        [
          [a, 12, 12, 1],
          [a + 2, 12, 12, 1],
        ],
        [j === 3 ? accent : dark],
        4,
        q,
      );
    }
    for (let j = 0; j < (detail ? 6 : 2); j++) {
      let u = -52 + j * 4;
      face(
        [
          [u, q - 5, 15],
          [u + 2, q - 5, 15],
          [u + 3, q + 5, 15],
          [u + 1, q + 5, 15],
        ],
        j === 4 ? accent : gap,
        9,
        j === 4,
      );
    }
    face(
      [
        [-56, q + side * 14, 1],
        [-24, q + side * 15, 2],
        [-4, q + side * 13, 2],
        [-26, q + side * 15, 5],
        [-56, q + side * 14, 4],
      ],
      accent,
      6,
      true,
    );
    let extension = deploy * 24;
    wing(
      [
        [8 + extension, podY - 3],
        [49 + extension, podY - 3],
        [58 + extension, podY + 1],
        [33 + extension, podY + 4],
        [8 + extension, podY + 4],
      ],
      -6,
      -2,
      steel,
      gap,
    );
    face(
      [
        [54 + extension, q - 2, -1],
        [59 + extension, q, -1],
        [54 + extension, q + 2, -1],
      ],
      accent,
      6,
      true,
    );
    for (let j = 0; j < 2; j++) {
      let f = q + side * (j ? 7 : 2);
      face(
        [
          [-65, f, 6],
          [-29, f, 9],
          [-59, f + side * 5, 31],
          [-79, f + side * 6, 33],
        ],
        j ? shell : gray,
        10,
      );
      face(
        [
          [-77, f + side * 6, 30],
          [-56, f + side * 5, 29],
          [-59, f + side * 5, 33],
          [-79, f + side * 6, 34],
        ],
        trim,
        14,
      );
    }
    eng.push(project([-85, q, 1]));
  }
  section(
    [
      [-81, 9, 8, 4],
      [-67, 19, 15, 4],
      [-41, 24, 19, 6],
      [-8, 21, 17, 6],
      [26, 18, 14, 4],
      [66, 12, 9, 2],
      [96, 6, 6, 0],
      [118, 1, 1, -2],
    ],
    [
      gray,
      dark,
      steel,
      [trim, shell, shell, trim, dark, gray, dark, gray],
      shell,
      [steel, shell, shell, steel, dark, dark, dark, steel],
      trim,
    ],
    2,
  );
  section(
    [
      [-21, 11, 3, 22],
      [-3, 15, 10, 21],
      [15, 14, 9, 18],
      [39, 10, 5, 15],
      [57, 2, 2, 11],
    ],
    [
      gray,
      ["#183545", "#79e4ff", "#388791", "#112c3e", gap, gap, gap, gap],
      ["#042438", "#2d758a", "#124058", "#09222f", gap, gap, gap, gap],
      dark,
    ],
    15,
  );
  for (let side of [-1, 1]) {
    face(
      [
        [-62, side * 19, 6],
        [-24, side * 25, 7],
        [30, side * 18, 7],
        [79, side * 10, 1],
        [8, side * 18, 1],
        [-62, side * 18, 1],
      ],
      trim,
      9,
    );
    face(
      [
        [-5, side * 21, 8],
        [43, side * 15, 5],
        [57, side * 13, 4],
        [3, side * 21, 5],
      ],
      accent,
      11,
      true,
    );
    face(
      [
        [-58, side * 16, 21],
        [-17, side * 14, 24],
        [-28, side * 6, 26],
        [-65, side * 8, 18],
      ],
      shell,
      10,
    );
    face(
      [
        [61, side * 11, 8],
        [95, side * 4, 4],
        [80, side * 4, 7],
      ],
      gray,
      8,
    );
  }
  if (detail)
    for (let j = 0; j < 7; j++) {
      let f = -56 + j * 4;
      face(
        [
          [f, -5, 26],
          [f + 2, -5, 26],
          [f + 2, 5, 26],
          [f, 5, 26],
        ],
        j % 3 === 0 ? accent : dark,
        14,
        true,
      );
    }
  eng.push(project([-80, 0, 3]));
  function exhaust([u, v], head) {
    c.save();
    c.translate(u, v);
    c.rotate(Math.atan2(-D * F, C));
    if (!head) {
      let l = (45 + power * 122) * (1 + 0.07 * sin(t * 49 + v)),
        k = hypot(C, D * F);
      l *= k;
      let g = c.createLinearGradient(-l, 0, 1, 0);
      g.addColorStop(0, accent + "00");
      g.addColorStop(0.7, accent + "99");
      g.addColorStop(1, "#ffffff");
      c.globalCompositeOperation = "lighter";
      poly(
        [
          [4, -7],
          [-l * 0.62, -4],
          [-l, 0],
          [-l * 0.62, 4],
          [4, 7],
        ],
        g,
      );
      glow(-14, 0, 33, accent, 0.62);
      poly(
        [
          [0, -4],
          [-l * 0.58, 0],
          [0, 4],
        ],
        "#eaffffbf",
      );
    } else if (D > -0.05) {
      glow(0, 0, 19, accent, 0.94);
      dot(0, 0, 4.8, "#efffff");
    }
    c.restore();
  }
  for (let p of eng) exhaust(p, false);
  faces.sort((a, b) => a.z - b.z);
  for (let f of faces) {
    let { p, col, l, lit } = f;
    poly(p, col);
    if (!lit) {
      c.fillStyle =
        l < 0.64
          ? "rgba(3,14,32," + clamp(0.46 - 0.52 * l, 0.055, 0.78) + ")"
          : "rgba(221,245,255," + 0.29 * l + ")";
      c.fill();
      c.strokeStyle = detail ? "#08182f88" : col;
      c.lineWidth = detail ? 0.38 : 0.85;
      c.stroke();
    }
  }
  for (let p of eng) exhaust(p, true);
  c.restore();
}
