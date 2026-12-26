/**
 * Part C UI Controller (Python Backend): Numerical Integration (Lab 5)
 */
(function (global) {
  'use strict';

  const NumLab = (global.NumLab = global.NumLab || {});
  const { API, Charts } = NumLab;

  const EXAMPLES = [
    { label: 'Lab 5 Ex.1: ∫₀² x² dx (n=4)', inputType: 'function', expr: 'x^2', a: 0, b: 2, n: 4, exact: '2.666667', rule: 'compare' },
    { label: 'Lab 5 Ex.2: ∫₁² 1/x dx (ln 2)', inputType: 'function', expr: '1/x', a: 1, b: 2, n: 4, exact: '0.693147', rule: 'compare' },
    { label: 'Lab 5 Ex.3: Finding π (n=8)', inputType: 'function', expr: '1/(1+x^2)', a: 0, b: 1, n: 8, exact: '0.785398', rule: 'simpson' },
    { label: 'Lab 5 Tabulated: Area of a Lake', inputType: 'tabulated', xText: '1, 1.2, 1.4, 1.6, 1.8, 2', yText: '0, 11, 15, 20, 11, 0', rule: 'trapezoidal' },
    { label: 'Fail Demo: Odd n in Simpson (n=5)', inputType: 'function', expr: 'x^2', a: 0, b: 2, n: 5, exact: '', rule: 'simpson' },
    { label: 'Fail Demo: Unequal Tabulated Spacing', inputType: 'tabulated', xText: '0, 1, 2.5, 4', yText: '1, 3, 5, 7', rule: 'trapezoidal' },
  ];

  let inputType = 'function';
  let ruleMode = 'trapezoidal';

  function fmt(v, d = 4) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    return Number(v.toFixed(d)).toString();
  }

  function parseNumberList(str) {
    return str.trim().split(/[\s,;]+/).filter(Boolean).map(Number);
  }

  function init() {
    const container = document.getElementById('section-integration');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Part C: Numerical Integration</h1>
          <p>Lab 5 (Computed in Python) — Composite Trapezoidal, Composite Simpson's &amp; Tabulated Data.</p>
        </div>
      </div>

      <div class="card">
        <div class="examples-bar" id="int-examples"><span class="examples-label">Lab Examples:</span></div>
        <div class="subtabs" id="int-rule-tabs">
          <button class="subtab active" data-rule="trapezoidal">1. Composite Trapezoidal</button>
          <button class="subtab" data-rule="simpson">2. Composite Simpson's</button>
          <button class="subtab compare-tab" data-rule="compare">Compare Both Rules</button>
        </div>

        <div class="btn-row" style="margin-bottom:14px;">
          <span style="font-size:0.86rem;font-weight:700;color:var(--navy);">Input Source:</span>
          <button class="btn btn-sm btn-primary" id="int-src-fn">Function f(x)</button>
          <button class="btn btn-sm btn-outline" id="int-src-tab">Tabulated Data (x, f(x))</button>
        </div>

        <div id="int-fn-form" class="form-grid">
          <div class="field wide"><label for="int-expr">Integrand f(x)</label><input id="int-expr" class="mono" type="text" value="1/x" /></div>
          <div class="field"><label for="int-a">Lower limit a</label><input id="int-a" type="number" step="any" value="1" /></div>
          <div class="field"><label for="int-b">Upper limit b</label><input id="int-b" type="number" step="any" value="2" /></div>
          <div class="field"><label for="int-n">Number of strips n</label><input id="int-n" type="number" step="1" min="1" value="4" /><span class="hint">Must be EVEN for Simpson's</span></div>
          <div class="field"><label for="int-exact">Exact Value (optional)</label><input id="int-exact" type="number" step="any" value="0.693147" /></div>
        </div>

        <div id="int-tab-form" class="form-grid hidden">
          <div class="field wide"><label for="int-x-list">x values (equally spaced)</label><input id="int-x-list" class="mono" type="text" value="1, 1.2, 1.4, 1.6, 1.8, 2" /></div>
          <div class="field wide"><label for="int-y-list">f(x) / Width values</label><input id="int-y-list" class="mono" type="text" value="0, 11, 15, 20, 11, 0" /></div>
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" id="int-solve-btn">Compute in Python</button>
          <button class="btn btn-outline" id="int-reset-btn">Reset</button>
        </div>
      </div>

      <div id="int-output"></div>
    `;

    const exBar = container.querySelector('#int-examples');
    EXAMPLES.forEach((ex) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-outline btn-sm';
      btn.textContent = ex.label;
      btn.addEventListener('click', () => {
        setInputType(ex.inputType);
        setRule(ex.rule);
        if (ex.inputType === 'function') {
          document.getElementById('int-expr').value = ex.expr;
          document.getElementById('int-a').value = ex.a;
          document.getElementById('int-b').value = ex.b;
          document.getElementById('int-n').value = ex.n;
          document.getElementById('int-exact').value = ex.exact || '';
        } else {
          document.getElementById('int-x-list').value = ex.xText;
          document.getElementById('int-y-list').value = ex.yText;
        }
        solve();
      });
      exBar.appendChild(btn);
    });

    container.querySelectorAll('#int-rule-tabs .subtab').forEach((btn) => btn.addEventListener('click', () => setRule(btn.dataset.rule)));
    document.getElementById('int-src-fn').addEventListener('click', () => setInputType('function'));
    document.getElementById('int-src-tab').addEventListener('click', () => setInputType('tabulated'));
    document.getElementById('int-solve-btn').addEventListener('click', solve);
    document.getElementById('int-reset-btn').addEventListener('click', reset);
  }

  function setInputType(type) {
    inputType = type;
    document.getElementById('int-fn-form').classList.toggle('hidden', type !== 'function');
    document.getElementById('int-tab-form').classList.toggle('hidden', type !== 'tabulated');
    document.getElementById('int-src-fn').className = type === 'function' ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-outline';
    document.getElementById('int-src-tab').className = type === 'tabulated' ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-outline';
  }

  function setRule(rule) {
    ruleMode = rule;
    document.querySelectorAll('#int-rule-tabs .subtab').forEach((b) => b.classList.toggle('active', b.dataset.rule === rule));
  }

  function reset() {
    ['int-expr', 'int-a', 'int-b', 'int-exact', 'int-x-list', 'int-y-list'].forEach((id) => (document.getElementById(id).value = ''));
    document.getElementById('int-n').value = '4';
    document.getElementById('int-output').innerHTML = '';
  }

  function buildLab5Table(res) {
    if (res.rows.length <= 13) {
      const xCells = res.rows.map((r) => `<td>${fmt(r.x, 4)}</td>`).join('');
      const fCells = res.rows.map((r) => `<td>${fmt(r.fx, 4)}</td>`).join('');
      const cCells = res.rows.map((r) => `<td><strong>${r.coeff}</strong></td>`).join('');
      const rCells = res.rows.map((r) => `<td><strong>${fmt(r.result, 4)}</strong></td>`).join('');
      return `<div class="table-wrap"><table class="lab-table"><tbody><tr><th class="row-header">x</th>${xCells}</tr><tr><th class="row-header">f(x)</th>${fCells}</tr><tr><th class="row-header">Multiply by</th>${cCells}</tr><tr class="sum-row"><th class="row-header">Result</th>${rCells}</tr></tbody></table></div>`;
    }
    const body = res.rows.map((r) => `<tr><td>${r.i}</td><td>${fmt(r.x, 4)}</td><td>${fmt(r.fx, 4)}</td><td>${r.coeff}</td><td><strong>${fmt(r.result, 4)}</strong></td></tr>`).join('');
    return `<div class="table-wrap"><table class="lab-table"><thead><tr><th>i</th><th>x</th><th>f(x)</th><th>Coefficient</th><th>Result</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }

  function drawAreaPlot(canvas, res, exprLabel) {
    const pts = res.rows;
    const polygons = [];
    for (let i = 0; i < pts.length - 1; i++) {
      polygons.push({
        points: [{ x: pts[i].x, y: 0 }, { x: pts[i].x, y: pts[i].fx }, { x: pts[i + 1].x, y: pts[i + 1].fx }, { x: pts[i + 1].x, y: 0 }],
        fill: res.rule === 'simpson' ? 'rgba(224, 150, 45, 0.22)' : 'rgba(31, 143, 130, 0.22)',
        stroke: res.rule === 'simpson' ? 'rgba(224, 150, 45, 0.8)' : 'rgba(31, 143, 130, 0.8)',
      });
    }
    const series = [];
    if (res.curve && res.curve.length) {
      series.push({ label: `f(x) = ${exprLabel}`, data: res.curve, color: Charts.PALETTE.navy, lineWidth: 2.5 });
    } else {
      series.push({ label: 'Tabulated f(x)', data: pts.map((p) => ({ x: p.x, y: p.fx })), color: Charts.PALETTE.navy, showPoints: true });
    }
    series.push({ label: `Nodes (n = ${res.n})`, type: 'scatter', data: pts.map((p) => ({ x: p.x, y: p.fx })), color: Charts.PALETTE.amber, radius: 4.5 });

    Charts.drawXYChart(canvas, { title: `${res.method} — Area ≈ ${fmt(res.area, 4)} (h = ${fmt(res.h, 4)})`, xLabel: 'x', yLabel: 'f(x)', shadedPolygons: polygons, series });
  }

  async function solve() {
    const out = document.getElementById('int-output');
    const expr = document.getElementById('int-expr').value;
    const exactRaw = document.getElementById('int-exact').value.trim();
    const exact = inputType === 'function' && exactRaw !== '' ? parseFloat(exactRaw) : null;

    const payload = inputType === 'function'
      ? { inputType, rule: ruleMode, expr, a: document.getElementById('int-a').value, b: document.getElementById('int-b').value, n: parseInt(document.getElementById('int-n').value, 10) }
      : { inputType, rule: ruleMode, x: parseNumberList(document.getElementById('int-x-list').value), y: parseNumberList(document.getElementById('int-y-list').value) };

    const res = await API.postJSON('/api/integration/solve', payload);

    if (ruleMode === 'compare') {
      if (res.error || res.trapezoidal.error) { out.innerHTML = `<div class="alert alert-error"><strong>Integration Error:</strong> ${res.error || res.trapezoidal.error}</div>`; return; }
      const { trapezoidal: trap, simpson: simp, study } = res;
      const simpWarn = simp.error ? `<div class="alert alert-warning"><strong>Simpson's Rule Rejected:</strong> ${simp.error}</div>` : '';
      out.innerHTML = `<div class="card"><div class="result-banner navy"><span>Trapezoidal vs Simpson's Comparison</span><span>n = ${trap.n}, h = ${fmt(trap.h, 4)}</span></div>${simpWarn}<div class="table-wrap"><table class="lab-table"><thead><tr><th>Method</th><th>Factor</th><th>Weighted Sum</th><th>Approx. Area</th>${exact !== null ? '<th>|Exact − Approx|</th>' : ''}</tr></thead><tbody><tr><td><strong>Composite Trapezoidal</strong></td><td>h / 2</td><td>${fmt(trap.sum, 4)}</td><td><strong>${fmt(trap.area, 6)}</strong></td>${exact !== null ? `<td>${fmt(Math.abs(exact - trap.area), 6)}</td>` : ''}</tr><tr><td><strong>Composite Simpson's</strong></td><td>h / 3</td><td>${simp.error ? '—' : fmt(simp.sum, 4)}</td><td><strong>${simp.error ? 'Rejected (odd n)' : fmt(simp.area, 6)}</strong></td>${exact !== null ? `<td>${simp.error ? '—' : fmt(Math.abs(exact - simp.area), 6)}</td>` : ''}</tr></tbody></table></div><div class="charts-grid"><div class="chart-box"><canvas id="int-cmp-area"></canvas></div>${study ? '<div class="chart-box"><canvas id="int-cmp-errn"></canvas></div>' : ''}</div><h4 style="margin:12px 0 6px;color:var(--navy);">Trapezoidal Table</h4>${buildLab5Table(trap)}${!simp.error ? `<h4 style="margin:12px 0 6px;color:var(--navy);">Simpson's Table</h4>${buildLab5Table(simp)}` : ''}</div>`;
      drawAreaPlot(document.getElementById('int-cmp-area'), simp.error ? trap : simp, expr);
      if (study) {
        const ref = exact !== null ? exact : study.referenceValue;
        if (ref !== null) {
          Charts.drawXYChart(document.getElementById('int-cmp-errn'), {
            title: 'Absolute Error vs Number of Strips n (Log Scale)', xLabel: 'Number of Strips (n)', yLabel: '|Error| (log₁₀)', yLog: true,
            series: [
              { label: 'Trapezoidal |Error|', color: Charts.PALETTE.navy, showPoints: true, data: study.nValues.map((nv, i) => ({ x: nv, y: Math.abs(ref - study.trapAreas[i]) })).filter((p) => p.y > 0) },
              { label: "Simpson's |Error|", color: Charts.PALETTE.teal, showPoints: true, data: study.nValues.map((nv, i) => ({ x: nv, y: Math.abs(ref - study.simpAreas[i]) })).filter((p) => p.y > 0) },
            ],
          });
        }
      }
      return;
    }

    if (res.error) { out.innerHTML = `<div class="alert alert-error"><strong>Integration Error:</strong> ${res.error}</div>`; return; }
    const errHtml = exact !== null ? `<span>Exact = ${fmt(exact, 6)} &nbsp;|&nbsp; |Error| = ${fmt(Math.abs(exact - res.area), 6)}</span>` : `<span>n = ${res.n} strips &nbsp;|&nbsp; h = ${fmt(res.h, 4)}</span>`;
    out.innerHTML = `<div class="card"><div class="result-banner"><span>${res.method} ⇒ Area ≈ ${fmt(res.area, 6)}</span>${errHtml}</div><div class="formula-box">h = (${fmt(res.b, 4)} − ${fmt(res.a, 4)}) / ${res.n} = <strong>${fmt(res.h, 4)}</strong><br/>Sum = <strong>${fmt(res.sum, 4)}</strong><br/>Area ≈ (h / ${res.divisor}) × Sum = <strong>${fmt(res.area, 6)}</strong></div><h3 class="card-title">Step-by-Step Lab 5 Table</h3>${buildLab5Table(res)}<div class="chart-box"><canvas id="int-area-chart"></canvas></div></div>`;
    drawAreaPlot(document.getElementById('int-area-chart'), res, expr);
  }

  NumLab.IntegrationUI = { init };
})(window);
