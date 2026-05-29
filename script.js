let current = {
  n: null,
  D: [],
  A: [],
  relation: [],
  nonReflexive: [],
  cover: [],
  transitive: [],
  step: 0
};

function toast(message) {
  const t = document.getElementById("toast");
  t.textContent = message;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3300);
}

function divisors(n) {
  const D = [];

  for (let i = 1; i <= n; i++) {
    if (n % i === 0) {
      D.push(i);
    }
  }

  return D;
}

function divides(a, b) {
  return b % a === 0;
}

function parseA(text, D) {
  const clean = text.replace(/\s+/g, "");

  if (!clean) {
    return [...D];
  }

  const parts = clean.split(",");
  const values = [];

  for (const part of parts) {
    if (!part) {
      return {
        error: "Formato inválido. Usa comas, por ejemplo: 1,2,3,6,12."
      };
    }

    const value = Number(part);

    if (!Number.isInteger(value)) {
      return {
        error: "El subconjunto A solo debe contener números enteros."
      };
    }

    values.push(value);
  }

  const A = [...new Set(values)].sort((a, b) => a - b);

  for (const value of A) {
    if (!D.includes(value)) {
      return {
        error: `El valor ${value} no pertenece al conjunto de divisores D.`
      };
    }
  }

  return A;
}

function buildRelation(A) {
  const R = [];

  for (const a of A) {
    for (const b of A) {
      if (divides(a, b)) {
        R.push([a, b]);
      }
    }
  }

  return R;
}

function nonReflexiveEdges(A) {
  const E = [];

  for (const a of A) {
    for (const b of A) {
      if (a !== b && divides(a, b)) {
        E.push([a, b]);
      }
    }
  }

  return E;
}

function coverEdges(A) {
  const cover = [];
  const removed = [];

  for (const a of A) {
    for (const b of A) {
      if (a === b || !divides(a, b)) {
        continue;
      }

      let isTransitive = false;

      for (const c of A) {
        if (c !== a && c !== b && divides(a, c) && divides(c, b)) {
          isTransitive = true;
          break;
        }
      }

      if (isTransitive) {
        removed.push([a, b]);
      } else {
        cover.push([a, b]);
      }
    }
  }

  return { cover, removed };
}

function hasseLevels(A, edges) {
  const parents = new Map(A.map(x => [x, []]));

  for (const [a, b] of edges) {
    parents.get(b).push(a);
  }

  const memo = new Map();

  function level(x) {
    if (memo.has(x)) {
      return memo.get(x);
    }

    const ps = parents.get(x);

    if (!ps || ps.length === 0) {
      memo.set(x, 0);
    } else {
      memo.set(x, 1 + Math.max(...ps.map(level)));
    }

    return memo.get(x);
  }

  A.forEach(level);

  const maxLevel = Math.max(...A.map(x => memo.get(x)), 0);
  const levels = [];

  for (let i = 0; i <= maxLevel; i++) {
    levels.push(A.filter(x => memo.get(x) === i).sort((a, b) => a - b));
  }

  return levels;
}

function getLayout(A, cover, width, height) {
  const baseEdges = cover.length ? cover : nonReflexiveEdges(A);
  const levels = hasseLevels(A, baseEdges);

  const top = 82;
  const bottom = 82;
  const left = 120;
  const right = 120;
  const usableW = width - left - right;
  const usableH = height - top - bottom;

  const positions = new Map();

  levels.forEach((level, index) => {
    const count = level.length;

    // Nivel 0 queda abajo. El nivel mayor queda arriba.
    const y = levels.length === 1
      ? height / 2
      : height - bottom - index * usableH / (levels.length - 1);

    level.forEach((value, j) => {
      const x = count === 1
        ? width / 2
        : left + j * usableW / (count - 1);

      positions.set(value, { x, y, level: index });
    });
  });

  return { positions, levels };
}

function processData() {
  const nText = document.getElementById("nInput").value.trim();
  const n = Number(nText);

  if (!Number.isInteger(n) || n <= 0 || n >= 1000) {
    toast("Ingrese un número natural válido menor que 1000.");
    return;
  }

  const D = divisors(n);
  const parsed = parseA(document.getElementById("aInput").value, D);

  if (parsed.error) {
    toast(parsed.error);
    return;
  }

  const A = parsed;
  const R = buildRelation(A);
  const nonReflexive = nonReflexiveEdges(A);
  const { cover, removed } = coverEdges(A);

  current = {
    n,
    D,
    A,
    relation: R,
    nonReflexive,
    cover,
    transitive: removed,
    step: current.step || 0
  };

  document.getElementById("statD").textContent = D.length;
  document.getElementById("statA").textContent = A.length;
  document.getElementById("statR").textContent = R.length;
  document.getElementById("statH").textContent = cover.length;
  document.getElementById("setBadge").textContent = `A = { ${A.join(", ")} }`;

  buildPairsOutput();
  buildMatrixOutput();
  setStep(current.step);
}

function buildPairsOutput() {
  const R = current.relation;
  const cover = current.cover;
  const removed = current.transitive;

  let text = "RELACIÓN POR PARES ORDENADOS\n";
  text += `{ ${R.map(([a, b]) => `(${a},${b})`).join(", ")} }\n\n`;

  text += "ARISTAS FINALES DEL HASSE\n";
  text += cover.length
    ? cover.map(([a, b]) => `${a} -> ${b}`).join("\n")
    : "No hay aristas directas.";

  text += "\n\nRELACIONES TRANSITIVAS ELIMINADAS\n";
  text += removed.length
    ? removed.map(([a, b]) => `${a} -> ${b}`).join("\n")
    : "No se eliminaron relaciones transitivas.";

  document.getElementById("pairsOutput").textContent = text;
}

function buildMatrixOutput() {
  const A = current.A;

  let html = `<table><thead><tr><th>R</th>${A.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>`;

  for (const a of A) {
    html += `<tr><th>${a}</th>`;

    for (const b of A) {
      const one = divides(a, b);
      html += `<td class="${one ? "one" : "zero"}">${one ? 1 : 0}</td>`;
    }

    html += `</tr>`;
  }

  html += `</tbody></table>`;

  document.getElementById("matrixOutput").innerHTML = html;
}

function setStep(step) {
  current.step = step;

  document.querySelectorAll(".step").forEach(button => {
    button.classList.toggle("active", Number(button.dataset.step) === step);
  });

  const titles = [
    "1. Relación completa",
    "2. Eliminación de reflexividad",
    "3. Eliminación de transitividad",
    "4. Diagrama de Hasse final"
  ];

  const explanations = [
    "<strong>Relación completa:</strong> se muestran todas las relaciones de divisibilidad, incluyendo bucles reflexivos (a,a).",
    "<strong>Sin reflexividad:</strong> se eliminan los bucles (a,a), porque el diagrama de Hasse no los representa visualmente.",
    "<strong>Transitivas removidas:</strong> las líneas rojas punteadas son conexiones redundantes. Si a divide a c y c divide a b, entonces a divide a b se sobreentiende y se elimina.",
    "<strong>Hasse final:</strong> solo quedan relaciones directas o de cobertura. El elemento mínimo queda abajo y el máximo arriba."
  ];

  document.getElementById("graphTitle").textContent = titles[step];
  document.getElementById("explainBox").innerHTML = explanations[step];

  drawGraph(step);
}

function drawGraph(step) {
  const svg = document.getElementById("graphSvg");
  const width = 980;
  const height = 590;

  svg.innerHTML = `
    <defs>
      <linearGradient id="nodeGradient" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0%" stop-color="#60a5fa" />
        <stop offset="100%" stop-color="#2563eb" />
      </linearGradient>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#163a66"></path>
      </marker>
    </defs>
  `;

  if (!current.A.length) {
    svg.innerHTML += `
      <text x="${width / 2}" y="${height / 2 - 14}" class="empty" font-size="25">Aún no hay diagrama</text>
      <text x="${width / 2}" y="${height / 2 + 22}" class="empty" font-size="15" opacity=".75">Ingresa n y presiona Procesar</text>
    `;
    return;
  }

  const A = current.A;
  const { positions, levels } = getLayout(A, current.cover, width, height);
  const maxPerLevel = Math.max(...levels.map(l => l.length));
  const radius = maxPerLevel >= 7 ? 22 : maxPerLevel >= 5 ? 26 : 32;

  let visibleEdges = [];
  let removedEdges = [];
  let showLoops = false;

  if (step === 0) {
    visibleEdges = current.nonReflexive;
    showLoops = true;
  } else if (step === 1) {
    visibleEdges = current.nonReflexive;
  } else if (step === 2) {
    visibleEdges = current.cover;
    removedEdges = current.transitive;
  } else {
    visibleEdges = current.cover;
  }

  levels.forEach((level, index) => {
    if (!level.length) {
      return;
    }

    const p = positions.get(level[0]);

    svg.innerHTML += `<line class="level-line" x1="90" y1="${p.y}" x2="890" y2="${p.y}"></line>`;
    svg.innerHTML += `<text class="level-label" x="28" y="${p.y + 5}">Nivel ${index}</text>`;
  });

  function edgeLine(edge, className) {
    const [a, b] = edge;
    const p1 = positions.get(a);
    const p2 = positions.get(b);

    if (!p1 || !p2) {
      return "";
    }

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const length = Math.sqrt(dx * dx + dy * dy) || 1;

    const x1 = p1.x + dx / length * radius;
    const y1 = p1.y + dy / length * radius;
    const x2 = p2.x - dx / length * radius;
    const y2 = p2.y - dy / length * radius;

    return `<line class="${className}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#arrow)"></line>`;
  }

  removedEdges.forEach(edge => {
    svg.innerHTML += edgeLine(edge, "edge removed");
  });

  visibleEdges.forEach(edge => {
    svg.innerHTML += edgeLine(edge, "edge");
  });

  if (showLoops) {
    A.forEach(value => {
      const p = positions.get(value);

      svg.innerHTML += `<path class="loop" d="M ${p.x + radius * .38} ${p.y - radius * .88} C ${p.x + radius * 1.45} ${p.y - radius * 2.28}, ${p.x - radius * 1.45} ${p.y - radius * 2.28}, ${p.x - radius * .38} ${p.y - radius * .88}"></path>`;
    });
  }

  const colors = ["#2563eb", "#7c3aed", "#0891b2", "#16a34a", "#ea580c", "#dc2626"];

  A.forEach(value => {
    const p = positions.get(value);
    const color = colors[p.level % colors.length];
    const fontSize = radius >= 30 ? 18 : 15;

    svg.innerHTML += `
      <g class="node">
        <circle class="shadow" cx="${p.x + 4}" cy="${p.y + 6}" r="${radius}"></circle>
        <circle class="main" cx="${p.x}" cy="${p.y}" r="${radius}" fill="${color}"></circle>
        <text x="${p.x}" y="${p.y}" font-size="${fontSize}">${value}</text>
      </g>
    `;
  });
}

function suggestA() {
  const n = Number(document.getElementById("nInput").value.trim());

  if (!Number.isInteger(n) || n <= 0 || n >= 1000) {
    toast("Primero ingrese un número natural válido menor que 1000.");
    return;
  }

  const D = divisors(n);

  if (D.length <= 8) {
    document.getElementById("aInput").value = D.join(",");
    toast("Como D es pequeño, se usó A = D.");
    return;
  }

  const A = new Set([1, n]);

  for (const value of D) {
    if (value !== 1 && value !== n && A.size < 8) {
      A.add(value);
    }
  }

  for (const value of [...D].reverse()) {
    if (value !== 1 && value !== n && A.size < 8) {
      A.add(value);
    }
  }

  document.getElementById("aInput").value = [...A].sort((a, b) => a - b).join(",");
  toast("Se generó un subconjunto A sugerido para mejorar la visualización.");
}

function useFullD() {
  document.getElementById("aInput").value = "";
  toast("El campo A quedó vacío. Al procesar se usará A = D.");
}

function clearAll() {
  document.getElementById("nInput").value = "";
  document.getElementById("aInput").value = "";

  current = {
    n: null,
    D: [],
    A: [],
    relation: [],
    nonReflexive: [],
    cover: [],
    transitive: [],
    step: 0
  };

  document.getElementById("statD").textContent = "0";
  document.getElementById("statA").textContent = "0";
  document.getElementById("statR").textContent = "0";
  document.getElementById("statH").textContent = "0";
  document.getElementById("setBadge").textContent = "A = { }";
  document.getElementById("pairsOutput").textContent = "Presiona Procesar para generar resultados.";
  document.getElementById("matrixOutput").innerHTML = "";

  setStep(0);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("processBtn").addEventListener("click", processData);
  document.getElementById("suggestBtn").addEventListener("click", suggestA);
  document.getElementById("fullDBtn").addEventListener("click", useFullD);
  document.getElementById("clearBtn").addEventListener("click", clearAll);

  document.querySelectorAll(".step").forEach(button => {
    button.addEventListener("click", () => setStep(Number(button.dataset.step)));
  });

  drawGraph(0);
});