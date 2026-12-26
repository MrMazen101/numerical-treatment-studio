/**
 * Part B UI Controller (Python Backend): Linear Systems (Labs 3 & 4)
 */
(function (global) {
  'use strict';

  const NumLab = (global.NumLab = global.NumLab || {});
  const { API, Charts } = NumLab;

  const EXAMPLES = [
    { label: 'Lab 3 Ex.1 (Needs Reorder)', n: 3, A: [[-3, -6, 2], [10, 2, -1], [1, 1, 5]], b: [-61.5, 27, -21.5], tol: 1, mode: 'compare' },
    { label: 'Lab 3 Ex.2 (Jacobi vs Seidel)', n: 3, A: [[4, -1, 1], [4, -8, 1], [-2, 1, 5]], b: [7, -21, 15], tol: 0.5, mode: 'jacobi' },
    { label: 'Lab 4 Ex.1 (LU + 3 RHS Reuse)', n: 3, A: [[2, -5, 1], [-1, 3, -1], [3, -4, 2]], b: [12, -8, 16], b2: [5, -2, 8], b3: [1, 1, 1], tol: 0.1, mode: 'lu' },
    { label: 'Fail Demo: LU Zero Pivot (Swap)', n: 2, A: [[0, 1], [1, 1]], b: [1, 3], b2: [2, 5], b3: [4, 7], tol: 0.1, mode: 'lu' },
    { label: 'Fail Demo: Non-Dominant Matrix', n: 3, A: [[1, 1, 1], [2, 3, 4], [1, 7, 1]], b: [3, 9, 9], tol: 1, mode: 'jacobi' },
    { label: 'Fail Demo: Singular Matrix (LU)', n: 2, A: [[1, 2], [2, 4]], b: [3, 6], b2: [1, 2], b3: [5, 10], tol: 0.1, mode: 'lu' },
  ];

  let currentMode = 'jacobi';
  let matSize = 3;

  function fmt(v, d = 4) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    const clean = Math.abs(v) < 1e-12 ? 0 : v;
    return Number(clean.toFixed(d)).toString();
  }

  function init() {
    const container = document.getElementById('section-linear');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Part B: Linear Systems (A·X = b)</h1>
          <p>Labs 3 &amp; 4 (Computed in Python) — Diagonal Dominance, Gauss-Jacobi, Gauss-Seidel &amp; Doolittle LU.</p>
        </div>
      </div>

      <div class="card">
        <div class="examples-bar" id="linear-examples"><span class="examples-label">Lab Examples:</span></div>
        <div class="subtabs" id="linear-tabs">
          <button class="subtab active" data-mode="jacobi">1. Gauss-Jacobi</button>
          <button class="subtab" data-mode="seidel">2. Gauss-Seidel</button>
          <button class="subtab compare-tab" data-mode="compare">Compare Jacobi vs Seidel</button>
          <button class="subtab" data-mode="lu">3. Doolittle LU (Reuse b₁, b₂, b₃)</button>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="lin-size">Matrix Size (n × n)</label>
            <select id="lin-size"><option value="2">2 × 2</option><option value="3" selected>3 × 3</option><option value="4">4 × 4</option><option value="5">5 × 5</option></select>
          </div>
          <div class="field" id="lin-tol-field"><label for="lin-tol">Tolerance (Max Error %)</label><input id="lin-tol" type="number" step="any" value="1" /></div>
          <div class="field" id="lin-maxiter-field"><label for="lin-maxiter">Max Iterations</label><input id="lin-maxiter" type="number" step="1" min="1" max="200" value="30" /></div>
          <div class="field" id="lin-reorder-field">
            <label for="lin-reorder">Non-Dominant Handling</label>
            <select id="lin-reorder"><option value="auto" selected>Auto-reorder rows if possible</option><option value="none">Keep exact row order</option></select>
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:0.86rem;font-weight:700;color:var(--navy);margin-bottom:6px;" id="lin-grid-label">Coefficient Matrix A and Right-Hand Side b</label>
          <div id="lin-matrix-wrap"></div>
        </div>

        <div id="lin-x0-wrap" style="margin-bottom:14px;">
          <label style="display:block;font-size:0.84rem;font-weight:700;color:var(--navy);margin-bottom:6px;">Initial Guess x⁽⁰⁾ (defaults to zeros)</label>
          <div id="lin-x0-grid" class="btn-row"></div>
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" id="lin-solve-btn">Solve in Python</button>
          <button class="btn btn-teal" id="lin-dom-btn">Check Dominance Only</button>
          <button class="btn btn-outline" id="lin-reset-btn">Reset</button>
        </div>
      </div>

      <div id="linear-output"></div>
    `;

    const exBar = container.querySelector('#linear-examples');
    EXAMPLES.forEach((ex) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-outline btn-sm';
      btn.textContent = ex.label;
      btn.addEventListener('click', () => loadExample(ex));
      exBar.appendChild(btn);
    });

    container.querySelectorAll('#linear-tabs .subtab').forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
    document.getElementById('lin-size').addEventListener('change', (e) => { matSize = parseInt(e.target.value, 10); buildMatrixGrid(); });
    document.getElementById('lin-solve-btn').addEventListener('click', solve);
    document.getElementById('lin-dom-btn').addEventListener('click', checkDominanceOnly);
    document.getElementById('lin-reset-btn').addEventListener('click', reset);

    buildMatrixGrid();
    loadExample(EXAMPLES[1], false);
  }

  function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('#linear-tabs .subtab').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    const isLU = mode === 'lu';
    document.getElementById('lin-tol-field').classList.toggle('hidden', isLU);
    document.getElementById('lin-maxiter-field').classList.toggle('hidden', isLU);
    document.getElementById('lin-reorder-field').classList.toggle('hidden', isLU);
    document.getElementById('lin-x0-wrap').classList.toggle('hidden', isLU);
    document.getElementById('lin-grid-label').textContent = isLU
      ? 'Coefficient Matrix A and 3 Right-Hand Sides (b⁽¹⁾, b⁽²⁾, b⁽³⁾) — L and U are computed ONCE in Python and reused'
      : 'Coefficient Matrix A and Right-Hand Side b';
    const prev = readGridState();
    buildMatrixGrid(prev.A, prev.bVectors);
  }

  function readGridState() {
    const A = [];
    const bCount = currentMode === 'lu' ? 3 : 1;
    const bVectors = Array.from({ length: bCount }, () => []);
    for (let i = 0; i < matSize; i++) {
      const row = [];
      for (let j = 0; j < matSize; j++) {
        const el = document.getElementById(`mat-a-${i}-${j}`);
        row.push(el ? parseFloat(el.value) : 0);
      }
      A.push(row);
      for (let k = 0; k < bCount; k++) {
        const bel = document.getElementById(`mat-b-${k}-${i}`);
        bVectors[k].push(bel ? parseFloat(bel.value) : 0);
      }
    }
    const x0 = [];
    for (let i = 0; i < matSize; i++) {
      const xel = document.getElementById(`mat-x0-${i}`);
      x0.push(xel ? parseFloat(xel.value) : 0);
    }
    return { A, bVectors, x0 };
  }

  function buildMatrixGrid(prefillA, prefillB) {
    const wrap = document.getElementById('lin-matrix-wrap');
    const isLU = currentMode === 'lu';
    const bCount = isLU ? 3 : 1;
    let html = `<div class="matrix-editor" style="grid-template-columns: repeat(${matSize}, auto) 24px repeat(${bCount}, auto);">`;
    for (let j = 0; j < matSize; j++) html += `<div style="text-align:center;font-size:0.78rem;font-weight:700;color:var(--muted);">x${j + 1}</div>`;
    html += `<div></div>`;
    for (let k = 0; k < bCount; k++) html += `<div style="text-align:center;font-size:0.78rem;font-weight:700;color:var(--teal);">${isLU ? `b⁽${k + 1}⁾` : 'b'}</div>`;
    for (let i = 0; i < matSize; i++) {
      for (let j = 0; j < matSize; j++) {
        const val = prefillA && prefillA[i] && Number.isFinite(prefillA[i][j]) ? prefillA[i][j] : i === j ? 4 : 1;
        html += `<input id="mat-a-${i}-${j}" type="number" step="any" value="${val}" />`;
      }
      html += `<div class="matrix-sep">=</div>`;
      for (let k = 0; k < bCount; k++) {
        const val = prefillB && prefillB[k] && Number.isFinite(prefillB[k][i]) ? prefillB[k][i] : (i + 1) * (k + 2);
        html += `<input id="mat-b-${k}-${i}" type="number" step="any" value="${val}" />`;
      }
    }
    html += `</div>`;
    wrap.innerHTML = html;

    const x0Grid = document.getElementById('lin-x0-grid');
    x0Grid.innerHTML = Array.from({ length: matSize }, (_, i) =>
      `<label style="display:inline-flex;align-items:center;gap:5px;font-size:0.85rem;">x${i + 1}⁽⁰⁾: <input id="mat-x0-${i}" type="number" step="any" value="0" style="width:68px;padding:6px;border:1.5px solid var(--border);border-radius:6px;text-align:center;font-family:monospace;" /></label>`
    ).join('');
  }

  function loadExample(ex, autoRun = true) {
    matSize = ex.n;
    document.getElementById('lin-size').value = String(ex.n);
    document.getElementById('lin-tol').value = String(ex.tol);
    currentMode = ex.mode;
    document.querySelectorAll('#linear-tabs .subtab').forEach((b) => b.classList.toggle('active', b.dataset.mode === ex.mode));
    const isLU = ex.mode === 'lu';
    document.getElementById('lin-tol-field').classList.toggle('hidden', isLU);
    document.getElementById('lin-maxiter-field').classList.toggle('hidden', isLU);
    document.getElementById('lin-reorder-field').classList.toggle('hidden', isLU);
    document.getElementById('lin-x0-wrap').classList.toggle('hidden', isLU);
    document.getElementById('lin-grid-label').textContent = isLU
      ? 'Coefficient Matrix A and 3 Right-Hand Sides (b⁽¹⁾, b⁽²⁾, b⁽³⁾) — L and U are computed ONCE in Python and reused'
      : 'Coefficient Matrix A and Right-Hand Side b';
    const bVecs = isLU ? [ex.b, ex.b2 || ex.b.map((v) => v + 2), ex.b3 || ex.b.map((v, idx) => idx + 1)] : [ex.b];
    buildMatrixGrid(ex.A, bVecs);
    if (autoRun) solve();
  }

  function reset() {
    buildMatrixGrid(Array.from({ length: matSize }, () => new Array(matSize).fill(0)), Array.from({ length: currentMode === 'lu' ? 3 : 1 }, () => new Array(matSize).fill(0)));
    document.getElementById('linear-output').innerHTML = '';
  }

  function validateGrid(A, bVectors) {
    for (let i = 0; i < A.length; i++) {
      for (let j = 0; j < A.length; j++) if (!Number.isFinite(A[i][j])) return `Invalid number in A[${i + 1},${j + 1}].`;
      for (let k = 0; k < bVectors.length; k++) if (!Number.isFinite(bVectors[k][i])) return `Invalid number in b⁽${k + 1}⁾[${i + 1}].`;
    }
    return null;
  }

  function renderMatrixHTML(M, caption) {
    return `<div class="matrix-box"><div class="matrix-bracket"><table>${M.map((r) => `<tr>${r.map((v) => `<td>${fmt(v, 4)}</td>`).join('')}</tr>`).join('')}</table></div><div class="matrix-caption">${caption}</div></div>`;
  }
  function renderVectorHTML(V, caption) {
    return `<div class="matrix-box"><div class="matrix-bracket"><table>${V.map((v) => `<tr><td>${fmt(v, 4)}</td></tr>`).join('')}</table></div><div class="matrix-caption">${caption}</div></div>`;
  }

  function renderDominanceCard(dom) {
    const badge = dom.isDominant ? `<span class="badge badge-teal">Diagonally Dominant ✓</span>` : `<span class="badge badge-coral">NOT Diagonally Dominant ✗</span>`;
    const reorderNote = dom.wasReordered ? `<div class="alert alert-info" style="margin-bottom:10px;">Rows automatically reordered to [${dom.order.map((r) => `Row ${r + 1}`).join(', ')}] for diagonal dominance.</div>` : '';
    const warnNote = dom.warning ? `<div class="alert alert-warning" style="margin-bottom:10px;">${dom.warning}</div>` : '';
    const checks = dom.rowChecks.map((c) => `<div style="font-family:monospace;font-size:0.88rem;margin:3px 0;color:${c.passed ? 'var(--teal)' : 'var(--coral)'};">Row ${c.row}: |${fmt(c.diagVal, 3)}| ${c.passed ? '&gt;' : '≤'} ${fmt(c.offSum, 3)} ${c.passed ? '✓' : '✗'}</div>`).join('');
    return `<div class="card"><h3 class="card-title">Step 0: Diagonal Dominance Check ${badge}</h3>${reorderNote}${warnNote}${checks}</div>`;
  }

  async function checkDominanceOnly() {
    const out = document.getElementById('linear-output');
    const { A, bVectors } = readGridState();
    const err = validateGrid(A, bVectors);
    if (err) { out.innerHTML = `<div class="alert alert-error">${err}</div>`; return; }
    const dom = await API.postJSON('/api/linear/dominance', { A, b: bVectors[0] });
    if (dom.error) { out.innerHTML = `<div class="alert alert-error">${dom.error}</div>`; return; }
    out.innerHTML = renderDominanceCard(dom);
  }

  function buildIterativeTableHTML(res) {
    const n = res.solution.length;
    const lastIdx = res.rows.length - 1;
    let header = '<th>n</th>';
    for (let i = 0; i < n; i++) header += `<th>x${i + 1}</th><th>Error x${i + 1} %</th>`;
    header += '<th>Max Error %</th>';
    const body = res.rows.map((r, idx) => {
      const cls = idx === lastIdx && res.converged ? 'converged-row' : '';
      let cells = `<td>${r.n}</td>`;
      for (let i = 0; i < n; i++) cells += `<td>${fmt(r.x[i], 4)}</td><td>${r.errors[i] === null ? '—' : fmt(r.errors[i], 3)}</td>`;
      cells += `<td><strong>${r.maxError === null ? '—' : fmt(r.maxError, 3)}</strong></td>`;
      return `<tr class="${cls}">${cells}</tr>`;
    }).join('');
    return `<div class="table-wrap"><table class="lab-table"><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  async function solve() {
    const out = document.getElementById('linear-output');
    const { A, bVectors, x0 } = readGridState();
    const err = validateGrid(A, bVectors);
    if (err) { out.innerHTML = `<div class="alert alert-error">${err}</div>`; return; }

    const res = await API.postJSON('/api/linear/solve', {
      mode: currentMode, A, bVectors, x0,
      tol: parseFloat(document.getElementById('lin-tol').value),
      maxIter: parseInt(document.getElementById('lin-maxiter').value, 10) || 30,
      autoReorder: document.getElementById('lin-reorder').value === 'auto',
    });

    if (currentMode === 'jacobi' || currentMode === 'seidel') {
      if (res.error) { out.innerHTML = `${res.dominance ? renderDominanceCard(res.dominance) : ''}<div class="alert alert-error">${res.error}</div>`; return; }
      const solStr = `(${res.solution.map((v) => fmt(v, 4)).join(', ')})`;
      out.innerHTML = `${renderDominanceCard(res.dominance)}<div class="card">${res.converged ? `<div class="result-banner"><span>${res.method} Converged ⇒ X ≈ ${solStr}</span><span>Iterations: ${res.iterations} &nbsp;|&nbsp; Max Error: ${fmt(res.finalMaxError, 4)}%</span></div>` : `<div class="alert alert-warning"><strong>Notice:</strong> ${res.warning}</div>`}<div class="formula-box"><strong>Iteration Formulas:</strong><br/>${res.formulas.join('<br/>')}</div><h3 class="card-title">Step-by-Step Iteration Table (${res.method})</h3>${buildIterativeTableHTML(res)}<div class="chart-box"><canvas id="lin-err-chart"></canvas></div></div>`;
      Charts.drawXYChart(document.getElementById('lin-err-chart'), {
        title: `${res.method} Convergence: Max Error % vs Iteration`, xLabel: 'Iteration (n)', yLabel: 'Max Error % (log scale)', yLog: true,
        series: [{ label: `${res.method} Max Error %`, data: res.rows.filter((r) => r.maxError > 0).map((r) => ({ x: r.n, y: r.maxError })), color: Charts.PALETTE.teal, showPoints: true }],
      });
      return;
    }

    if (currentMode === 'compare') {
      if (res.error || res.jacobi.error || res.seidel.error) { out.innerHTML = `<div class="alert alert-error">${res.error || res.jacobi.error || res.seidel.error}</div>`; return; }
      const { jacobi: jac, seidel: sei } = res;
      out.innerHTML = `${renderDominanceCard(jac.dominance)}<div class="card"><div class="result-banner navy"><span>Gauss-Jacobi vs Gauss-Seidel Comparison</span><span>Computed in Python</span></div><div class="table-wrap"><table class="lab-table"><thead><tr><th>Method</th><th>Status</th><th>Iterations</th><th>Final Max Error %</th><th>Solution X</th></tr></thead><tbody><tr><td><strong>Gauss-Jacobi</strong></td><td>${jac.converged ? '<span class="badge badge-teal">Converged</span>' : '<span class="badge badge-coral">Not Converged</span>'}</td><td>${jac.iterations}</td><td>${fmt(jac.finalMaxError, 4)}%</td><td>(${jac.solution.map((v) => fmt(v, 4)).join(', ')})</td></tr><tr><td><strong>Gauss-Seidel</strong></td><td>${sei.converged ? '<span class="badge badge-teal">Converged</span>' : '<span class="badge badge-coral">Not Converged</span>'}</td><td>${sei.iterations}</td><td>${fmt(sei.finalMaxError, 4)}%</td><td>(${sei.solution.map((v) => fmt(v, 4)).join(', ')})</td></tr></tbody></table></div><div class="charts-grid"><div class="chart-box"><canvas id="lin-cmp-err"></canvas></div><div class="chart-box"><canvas id="lin-cmp-bar"></canvas></div></div><details><summary style="cursor:pointer;font-weight:700;color:var(--navy);padding:6px 0;">View Full Iteration Tables</summary><h4 style="margin:12px 0 6px;color:var(--navy);">Gauss-Jacobi</h4>${buildIterativeTableHTML(jac)}<h4 style="margin:12px 0 6px;color:var(--navy);">Gauss-Seidel</h4>${buildIterativeTableHTML(sei)}</details></div>`;
      Charts.drawXYChart(document.getElementById('lin-cmp-err'), {
        title: 'Max Error % vs Iteration (Log Scale)', xLabel: 'Iteration (n)', yLabel: 'Max Error % (log₁₀)', yLog: true,
        series: [
          { label: 'Gauss-Jacobi', color: Charts.PALETTE.navy, showPoints: true, data: jac.rows.filter((r) => r.maxError > 0).map((r) => ({ x: r.n, y: r.maxError })) },
          { label: 'Gauss-Seidel', color: Charts.PALETTE.teal, showPoints: true, data: sei.rows.filter((r) => r.maxError > 0).map((r) => ({ x: r.n, y: r.maxError })) },
        ],
      });
      Charts.drawBarChart(document.getElementById('lin-cmp-bar'), {
        title: 'Iterations Needed (Seidel vs Jacobi)', yLabel: 'Iterations',
        bars: [
          { label: 'Gauss-Seidel', value: sei.converged ? sei.iterations : 0, displayValue: sei.converged ? sei.iterations : 'N/A', color: Charts.PALETTE.teal },
          { label: 'Gauss-Jacobi', value: jac.converged ? jac.iterations : 0, displayValue: jac.converged ? jac.iterations : 'N/A', color: Charts.PALETTE.navy },
        ],
      });
      return;
    }

    // LU Decomposition
    if (res.error) { out.innerHTML = `<div class="alert alert-error"><strong>LU Decomposition Failed:</strong> ${res.error}</div>`; return; }
    const swapBanner = res.wasSwapped
      ? `<div class="alert alert-warning"><strong>Zero Pivot Handled (Row Swap):</strong> ${res.swaps.map((s) => `Row ${s.row1} ↔ Row ${s.row2}`).join('; ')}. Satisfies <strong>P·A = L·U</strong>.</div>`
      : `<div class="alert alert-success"><strong>No Row Swaps Needed:</strong> Satisfies <strong>A = L·U</strong>.</div>`;
    const verifyLabel = res.wasSwapped ? 'P·A = L·U' : 'L·U = A';
    const rhsCards = res.solutions.map((sol) => `<div class="card" style="background:#faf8f4;"><h4 style="margin:0 0 10px;color:var(--navy);">Right-Hand Side b⁽${sol.index}⁾ <span class="badge badge-teal">Reused L &amp; U</span></h4><div class="matrix-display-row">${renderVectorHTML(sol.b, `b⁽${sol.index}⁾`)}<span style="font-weight:700;">→ Forward →</span>${renderVectorHTML(sol.Y, `Y⁽${sol.index}⁾`)}<span style="font-weight:700;">→ Backward →</span>${renderVectorHTML(sol.X, `X⁽${sol.index}⁾`)}</div><div class="result-banner" style="margin-bottom:0;padding:10px 14px;font-size:0.94rem;"><span>X⁽${sol.index}⁾ = (${sol.X.map((v) => fmt(v, 4)).join(', ')})</span><span>max|A·X − b| = ${sol.maxEqResidual.toExponential(2)}</span></div></div>`).join('');

    out.innerHTML = `<div class="card"><div class="result-banner navy"><span>Step 1: Doolittle LU Computed ONCE in Python</span><span>Verify (${verifyLabel}): ${res.verification.verified ? 'PASSED ✓' : 'Check'} (max diff = ${res.verification.maxResidual.toExponential(2)})</span></div>${swapBanner}<div class="matrix-display-row">${res.wasSwapped ? renderMatrixHTML(res.P, 'P') + '<span style="font-size:1.3rem;font-weight:700;">·</span>' : ''}${renderMatrixHTML(A, 'A')}<span style="font-size:1.3rem;font-weight:700;">=</span>${renderMatrixHTML(res.L, 'L (1s on diag)')}<span style="font-size:1.3rem;font-weight:700;">·</span>${renderMatrixHTML(res.U, 'U')}</div><h3 class="card-title">Verification (${verifyLabel})</h3><div class="matrix-display-row">${renderMatrixHTML(res.verification.LU, 'L · U')}<span style="font-size:1.3rem;font-weight:700;">=</span>${renderMatrixHTML(res.verification.PA, res.wasSwapped ? 'P · A' : 'A')}</div><h3 class="card-title">Step 2 &amp; 3: Reusing L and U for ${res.solutions.length} Right-Hand Sides</h3>${rhsCards}</div>`;
  }

  NumLab.LinearUI = { init };
})(window);
