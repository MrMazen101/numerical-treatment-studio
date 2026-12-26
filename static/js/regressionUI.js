/**
 * Part D UI Controller (Python Backend): Regression / Least Squares (Lab 6)
 */
(function (global) {
  'use strict';

  const NumLab = (global.NumLab = global.NumLab || {});
  const { API, Charts } = NumLab;

  const EXAMPLES = [
    { label: 'Lab 6 Linear Ex.1', x: [0.5, 0.8, 1.5, 2.5, 4, 4.5], y: [1.1, 2.4, 5.3, 7.6, 8.9, 9.3], predX: 3, mode: 'linear' },
    { label: 'Lab 6 Exponential (Radiation)', x: [0, 1, 3, 5, 7, 9], y: [1.0, 0.891, 0.708, 0.562, 0.447, 0.355], predX: 24, mode: 'exponential' },
    { label: 'Lab 6 Power Ex.', x: [1, 2, 3, 4, 5], y: [0.5, 1.7, 3.4, 5.7, 8.4], predX: 6, mode: 'power' },
    { label: 'Lab 6 Quadratic Ex.', x: [0, 1, 2, 3, 4], y: [1, 1.8, 3.3, 5.6, 8.4], predX: 5, mode: 'quadratic' },
    { label: 'Best Model Demo (All 4)', x: [1, 2, 3, 4, 5], y: [2, 8, 18, 32, 50], predX: 6, mode: 'best' },
    { label: 'Fail Demo: Non-Positive Data for Ln', x: [-2, -1, 0, 1, 2], y: [7, 2, -1, 2, 7], predX: 3, mode: 'exponential' },
  ];

  let currentMode = 'linear';

  function fmt(v, d = 4) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    return Number(v.toFixed(d)).toString();
  }

  function makePredictFn(modelRes) {
    const p = modelRes.params;
    if (modelRes.model === 'linear') return (x) => p.a0 + p.a1 * x;
    if (modelRes.model === 'exponential') return (x) => p.a * Math.exp(p.b * x);
    if (modelRes.model === 'power') return (x) => (x > 0 ? p.a * Math.pow(x, p.b) : NaN);
    return (x) => p.a0 + p.a1 * x + p.a2 * x * x;
  }

  function init() {
    const container = document.getElementById('section-regression');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Part D: Regression (Least Squares)</h1>
          <p>Lab 6 (Computed in Python) — Linear, Exponential, Power, Quadratic (via Part B LU Solver) &amp; Best Model Ranking.</p>
        </div>
      </div>

      <div class="card">
        <div class="examples-bar" id="reg-examples"><span class="examples-label">Lab 6 Examples:</span></div>
        <div class="subtabs" id="reg-tabs">
          <button class="subtab active" data-mode="linear">1. Linear (a₀ + a₁x)</button>
          <button class="subtab" data-mode="exponential">2. Exponential (a·eᵇˣ)</button>
          <button class="subtab" data-mode="power">3. Power (a·xᵇ)</button>
          <button class="subtab" data-mode="quadratic">4. Quadratic (a₀ + a₁x + a₂x²)</button>
          <button class="subtab compare-tab" data-mode="best">★ Best Model (Rank by R²)</button>
        </div>

        <div class="two-col" style="margin-bottom:14px;">
          <div>
            <label style="display:block;font-size:0.86rem;font-weight:700;color:var(--navy);margin-bottom:6px;">Data Points Table (x, y)</label>
            <table class="points-table"><thead><tr><th>#</th><th>x</th><th>y</th><th></th></tr></thead><tbody id="reg-points-body"></tbody></table>
            <button class="btn btn-outline btn-sm" id="reg-add-row">+ Add Point</button>
          </div>
          <div>
            <label for="reg-paste" style="display:block;font-size:0.86rem;font-weight:700;color:var(--navy);margin-bottom:6px;">Or Paste Data as List ("x, y" per line)</label>
            <textarea id="reg-paste" class="mono" rows="6" style="width:100%;padding:9px;border:1.5px solid var(--border);border-radius:8px;"></textarea>
            <div class="btn-row" style="margin-top:8px;"><button class="btn btn-outline btn-sm" id="reg-apply-paste">Load Pasted Points into Table</button></div>
          </div>
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" id="reg-fit-btn">Fit in Python</button>
          <button class="btn btn-teal" id="reg-best-btn">★ Find Best Model</button>
          <button class="btn btn-outline" id="reg-reset-btn">Reset</button>
        </div>
      </div>

      <div id="reg-output"></div>
    `;

    const exBar = container.querySelector('#reg-examples');
    EXAMPLES.forEach((ex) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-outline btn-sm';
      btn.textContent = ex.label;
      btn.addEventListener('click', () => { setPoints(ex.x, ex.y); setMode(ex.mode); solve(ex.predX); });
      exBar.appendChild(btn);
    });

    container.querySelectorAll('#reg-tabs .subtab').forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
    document.getElementById('reg-add-row').addEventListener('click', () => addRow('', ''));
    document.getElementById('reg-apply-paste').addEventListener('click', applyPastedData);
    document.getElementById('reg-fit-btn').addEventListener('click', () => solve());
    document.getElementById('reg-best-btn').addEventListener('click', () => { setMode('best'); solve(); });
    document.getElementById('reg-reset-btn').addEventListener('click', reset);

    setPoints(EXAMPLES[0].x, EXAMPLES[0].y);
  }

  function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('#reg-tabs .subtab').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  }

  function addRow(xVal, yVal) {
    const tbody = document.getElementById('reg-points-body');
    const tr = document.createElement('tr');
    tr.innerHTML = `<td style="text-align:center;color:var(--muted);font-weight:600;">${tbody.children.length + 1}</td><td><input type="number" step="any" class="reg-x" value="${xVal}" /></td><td><input type="number" step="any" class="reg-y" value="${yVal}" /></td><td><button type="button" class="btn btn-outline btn-sm reg-del">✕</button></td>`;
    tr.querySelector('.reg-del').addEventListener('click', () => { tr.remove(); document.querySelectorAll('#reg-points-body tr').forEach((r, i) => (r.children[0].textContent = String(i + 1))); });
    tbody.appendChild(tr);
  }

  function setPoints(xArr, yArr) {
    document.getElementById('reg-points-body').innerHTML = '';
    for (let i = 0; i < xArr.length; i++) addRow(xArr[i], yArr[i]);
    document.getElementById('reg-paste').value = xArr.map((x, i) => `${x}, ${yArr[i]}`).join('\n');
  }

  function applyPastedData() {
    const text = document.getElementById('reg-paste').value.trim();
    const out = document.getElementById('reg-output');
    if (!text) return;
    const xs = [], ys = [];
    for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
      const parts = line.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
        out.innerHTML = `<div class="alert alert-error">Could not parse line "${line}".</div>`;
        return;
      }
      xs.push(parts[0]); ys.push(parts[1]);
    }
    setPoints(xs, ys);
    out.innerHTML = `<div class="alert alert-success">Loaded ${xs.length} data points into the table.</div>`;
  }

  function readPoints() {
    return {
      xs: Array.from(document.querySelectorAll('.reg-x')).map((el) => parseFloat(el.value)),
      ys: Array.from(document.querySelectorAll('.reg-y')).map((el) => parseFloat(el.value)),
    };
  }

  function reset() {
    setPoints(['', '', ''], ['', '', '']);
    document.getElementById('reg-paste').value = '';
    document.getElementById('reg-output').innerHTML = '';
  }

  function buildSumsTableHTML(res) {
    const headers = res.tableColumns.map((c) => `<th>${c}</th>`).join('');
    const rows = res.tableRows.map((r) => `<tr>${r.map((v) => `<td>${fmt(v, 4)}</td>`).join('')}</tr>`).join('');
    const sums = res.sumRow.map((v) => `<td>${v === null ? '—' : 'Σ = ' + fmt(v, 4)}</td>`).join('');
    return `<div class="table-wrap"><table class="lab-table"><thead><tr>${headers}</tr></thead><tbody>${rows}<tr class="sum-row">${sums}</tr></tbody></table></div>`;
  }

  function bindPredictionBox(predictFn, defaultX) {
    const input = document.getElementById('reg-pred-x');
    const out = document.getElementById('reg-pred-y');
    const calc = () => {
      const xv = parseFloat(input.value);
      if (!Number.isFinite(xv)) { out.textContent = 'Enter a valid x'; return; }
      const yv = predictFn(xv);
      out.textContent = Number.isFinite(yv) ? `y(${xv}) ≈ ${fmt(yv, 4)}` : 'Undefined (requires x > 0 for Power model)';
    };
    if (defaultX !== undefined) input.value = defaultX;
    input.addEventListener('input', calc);
    document.getElementById('reg-pred-btn').addEventListener('click', calc);
    if (input.value !== '') calc();
  }

  function drawRegressionChart(canvas, xs, ys, models) {
    const colors = [Charts.PALETTE.teal, Charts.PALETTE.navy, Charts.PALETTE.amber, Charts.PALETTE.coral];
    const series = models.map((m, idx) => ({
      label: `${m.name} (R²=${fmt(m.r2, 4)})`,
      data: m.curve || [],
      color: colors[idx % colors.length],
      lineWidth: idx === 0 ? 2.8 : 2,
      dashed: idx > 0,
    }));
    series.push({ label: 'Data Points', type: 'scatter', data: xs.map((x, i) => ({ x, y: ys[i] })), color: Charts.PALETTE.amber, radius: 5.5 });
    Charts.drawXYChart(canvas, {
      title: models.length > 1 ? 'Regression Models Comparison (Fitted Curves vs Data)' : `${models[0].name} Regression: ${models[0].equationText}`,
      xLabel: 'x', yLabel: 'y', series,
    });
  }

  async function solve(defaultPredX) {
    const out = document.getElementById('reg-output');
    const { xs, ys } = readPoints();
    if (xs.some((v) => !Number.isFinite(v)) || ys.some((v) => !Number.isFinite(v))) {
      out.innerHTML = `<div class="alert alert-error">Please fill in valid numeric values for every (x, y) row.</div>`;
      return;
    }

    const res = await API.postJSON('/api/regression/solve', { mode: currentMode, x: xs, y: ys });

    if (currentMode === 'best') {
      if (res.error || !res.best) {
        out.innerHTML = `<div class="alert alert-error">${res.error || 'No valid model could be fitted.'}</div>`;
        return;
      }
      const rankRows = res.ranked.map((m, idx) => `<tr class="${idx === 0 ? 'converged-row' : ''}"><td>#${idx + 1} ${idx === 0 ? '★ Best' : ''}</td><td><strong>${m.name}</strong></td><td>${m.equationText}</td><td><strong>${fmt(m.r2, 6)}</strong></td><td>${fmt(m.sse, 6)}</td></tr>`).join('');
      const skippedHtml = res.skipped.length ? `<div class="alert alert-warning"><strong>Skipped Models:</strong><br/>${res.skipped.map((s) => `• <strong>${s.name}:</strong> ${s.error}`).join('<br/>')}</div>` : '';

      out.innerHTML = `<div class="card"><div class="result-banner"><span>★ Best Model: ${res.best.name} ⇒ ${res.best.equationText}</span><span>R² = ${fmt(res.best.r2, 6)} &nbsp;|&nbsp; SSE = ${fmt(res.best.sse, 6)}</span></div>${skippedHtml}<h3 class="card-title">Model Ranking by R²</h3><div class="table-wrap"><table class="lab-table"><thead><tr><th>Rank</th><th>Model</th><th>Fitted Equation</th><th>R²</th><th>SSE</th></tr></thead><tbody>${rankRows}</tbody></table></div><div class="card" style="background:#faf8f4;"><h4 style="margin:0 0 8px;color:var(--navy);">Prediction Box (${res.best.name})</h4><div class="btn-row"><label for="reg-pred-x" style="font-weight:600;">Enter x:</label><input id="reg-pred-x" type="number" step="any" style="width:120px;padding:7px 10px;border:1.5px solid var(--border);border-radius:7px;" /><button class="btn btn-teal btn-sm" id="reg-pred-btn">Predict y</button><strong id="reg-pred-y" style="font-family:monospace;font-size:1.05rem;color:var(--navy);margin-left:8px;"></strong></div></div><div class="chart-box"><canvas id="reg-best-chart"></canvas></div><h3 class="card-title" style="margin-top:16px;">Sums Table (${res.best.name})</h3>${buildSumsTableHTML(res.best)}</div>`;
      bindPredictionBox(makePredictFn(res.best), defaultPredX);
      drawRegressionChart(document.getElementById('reg-best-chart'), xs, ys, res.ranked);
      return;
    }

    if (res.error) { out.innerHTML = `<div class="alert alert-error"><strong>${res.name || 'Regression'} Error:</strong> ${res.error}</div>`; return; }

    let extraSteps = '';
    if (res.linearFormText) {
      extraSteps = `<div class="formula-box"><strong>Linearisation &amp; Back-Transformation:</strong><br/>${res.linearFormText}</div>`;
    } else if (res.normalSystem) {
      const { A, b } = res.normalSystem;
      extraSteps = `<div class="formula-box"><strong>3 Normal Equations (Solved via our Python Part B Doolittle LU Solver):</strong><br/>${fmt(A[0][0], 4)}·a₀ + ${fmt(A[0][1], 4)}·a₁ + ${fmt(A[0][2], 4)}·a₂ = ${fmt(b[0], 4)}<br/>${fmt(A[1][0], 4)}·a₀ + ${fmt(A[1][1], 4)}·a₁ + ${fmt(A[1][2], 4)}·a₂ = ${fmt(b[1], 4)}<br/>${fmt(A[2][0], 4)}·a₀ + ${fmt(A[2][1], 4)}·a₁ + ${fmt(A[2][2], 4)}·a₂ = ${fmt(b[2], 4)}<br/>⇒ a₀ = <strong>${fmt(res.params.a0, 4)}</strong>, a₁ = <strong>${fmt(res.params.a1, 4)}</strong>, a₂ = <strong>${fmt(res.params.a2, 4)}</strong></div>`;
    } else {
      extraSteps = `<div class="formula-box">D = n·Σx² − (Σx)² = <strong>${fmt(res.sums.D, 4)}</strong><br/>a₀ = <strong>${fmt(res.params.a0, 4)}</strong>, &nbsp; a₁ = <strong>${fmt(res.params.a1, 4)}</strong></div>`;
    }

    out.innerHTML = `<div class="card"><div class="result-banner"><span>${res.name} Fit ⇒ ${res.equationText}</span><span>R² = ${fmt(res.r2, 6)} &nbsp;|&nbsp; SSE = ${fmt(res.sse, 6)}</span></div><div class="stat-grid"><div class="stat-box"><div class="stat-label">Data Points (n)</div><div class="stat-value">${xs.length}</div></div><div class="stat-box"><div class="stat-label">SSE</div><div class="stat-value">${fmt(res.sse, 6)}</div></div><div class="stat-box"><div class="stat-label">R² Score</div><div class="stat-value">${fmt(res.r2, 6)}</div></div></div>${extraSteps}<div class="card" style="background:#faf8f4;"><h4 style="margin:0 0 8px;color:var(--navy);">Prediction Box ("enter x, get y")</h4><div class="btn-row"><label for="reg-pred-x" style="font-weight:600;">Enter x:</label><input id="reg-pred-x" type="number" step="any" style="width:120px;padding:7px 10px;border:1.5px solid var(--border);border-radius:7px;" /><button class="btn btn-teal btn-sm" id="reg-pred-btn">Predict y</button><strong id="reg-pred-y" style="font-family:monospace;font-size:1.05rem;color:var(--navy);margin-left:8px;"></strong></div></div><h3 class="card-title">Step-by-Step Sums Table (${res.name})</h3>${buildSumsTableHTML(res)}<div class="chart-box"><canvas id="reg-single-chart"></canvas></div></div>`;
    bindPredictionBox(makePredictFn(res), defaultPredX);
    drawRegressionChart(document.getElementById('reg-single-chart'), xs, ys, [res]);
  }

  NumLab.RegressionUI = { init };
})(window);
