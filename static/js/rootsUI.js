/**
 * Part A UI Controller (Python Backend): Roots of Non-linear Equations (Labs 1 & 2)
 */
(function (global) {
  'use strict';

  const NumLab = (global.NumLab = global.NumLab || {});
  const { API, Charts } = NumLab;

  const EXAMPLES = [
    { label: 'Lab 2 Compare: x³ − 2x − 7', expr: 'x^3 - 2*x - 7', dexpr: '3*x^2 - 2', a: 2, b: 3, x0: 2.5, xm1: 2, tol: 0.01, mode: 'compare' },
    { label: 'Lab 1/2: cos(x) − 2x', expr: 'cos(x) - 2*x', dexpr: '-sin(x) - 2', a: 0, b: 1, x0: 0.5, xm1: 0, tol: 0.1, mode: 'bisection' },
    { label: 'Lab 2 Ex.1: x³ + x − 6', expr: 'x^3 + x - 6', dexpr: '3*x^2 + 1', a: 1, b: 2, x0: 1.5, xm1: 1, tol: 0.01, mode: 'newton' },
    { label: 'Lab 1/2: e^x − 4x', expr: 'e^x - 4*x', dexpr: 'e^x - 4', a: 0, b: 1, x0: 0, xm1: 0, tol: 0.1, mode: 'secant' },
    { label: 'Fail Demo: Newton Cycle (x³−2x+2)', expr: 'x^3 - 2*x + 2', dexpr: '3*x^2 - 2', a: -2, b: -1, x0: 0, xm1: -2, tol: 0.1, mode: 'newton' },
    { label: 'Fail Demo: f′(x)=0 (x²−4 at x₀=0)', expr: 'x^2 - 4', dexpr: '2*x', a: 0, b: 1, x0: 0, xm1: 0, tol: 0.1, mode: 'newton' },
  ];

  let currentMode = 'bisection';

  function fmt(v, d = 6) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '—';
    return Number(v.toFixed(d)).toString();
  }

  function init() {
    const container = document.getElementById('section-roots');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Part A: Roots of Non-linear Equations</h1>
          <p>Labs 1 &amp; 2 (Computed in Python) — Bisection, Newton-Raphson, Secant, Interval Scanner &amp; 3-Method Comparison.</p>
        </div>
      </div>

      <div class="card">
        <div class="examples-bar" id="roots-examples"><span class="examples-label">Lab Examples:</span></div>
        <div class="subtabs" id="roots-tabs">
          <button class="subtab active" data-mode="bisection">1. Bisection</button>
          <button class="subtab" data-mode="newton">2. Newton-Raphson</button>
          <button class="subtab" data-mode="secant">3. Secant</button>
          <button class="subtab compare-tab" data-mode="compare">Compare All 3 Methods</button>
        </div>

        <div class="form-grid">
          <div class="field wide">
            <label for="roots-expr">Function f(x)</label>
            <input id="roots-expr" class="mono" type="text" value="cos(x) - 2*x" />
            <span class="hint">Supports +, -, *, /, ^, sin, cos, tan, ln, exp, e^x, sqrt, pi (radians)</span>
          </div>
          <div class="field wide" id="field-dexpr">
            <label for="roots-dexpr">Derivative f′(x) <span class="hint">(leave blank for automatic derivative)</span></label>
            <input id="roots-dexpr" class="mono" type="text" value="-sin(x) - 2" />
          </div>
          <div class="field" id="field-a"><label for="roots-a">Lower bound a</label><input id="roots-a" type="number" step="any" value="0" /></div>
          <div class="field" id="field-b"><label for="roots-b">Upper bound b</label><input id="roots-b" type="number" step="any" value="1" /></div>
          <div class="field" id="field-xm1"><label for="roots-xm1">First guess x₋₁</label><input id="roots-xm1" type="number" step="any" value="0" /></div>
          <div class="field" id="field-x0"><label for="roots-x0">Starting guess x₀</label><input id="roots-x0" type="number" step="any" value="0.5" /></div>
          <div class="field"><label for="roots-tol">Tolerance (%)</label><input id="roots-tol" type="number" step="any" value="0.1" /></div>
          <div class="field"><label for="roots-maxiter">Max Iterations</label><input id="roots-maxiter" type="number" step="1" min="1" max="500" value="50" /></div>
        </div>

        <div class="btn-row">
          <button class="btn btn-primary" id="roots-solve-btn">Solve in Python</button>
          <button class="btn btn-outline" id="roots-reset-btn">Reset</button>
        </div>
      </div>

      <div id="roots-output"></div>

      <div class="two-col">
        <div class="card">
          <h3 class="card-title">Lab 1 Tool: Integer Sign-Change Scanner</h3>
          <div class="form-grid">
            <div class="field"><label for="scan-start">Start Integer</label><input id="scan-start" type="number" step="1" value="-5" /></div>
            <div class="field"><label for="scan-end">End Integer</label><input id="scan-end" type="number" step="1" value="5" /></div>
          </div>
          <button class="btn btn-teal btn-sm" id="scan-btn">Scan Integers</button>
          <div id="scan-output" style="margin-top:12px;"></div>
        </div>

        <div class="card">
          <h3 class="card-title">Lab 1 Tool: Bisection Iteration Count</h3>
          <p class="hint" style="margin-top:-8px;margin-bottom:12px;">Formula: <strong>n ≥ log₂((b − a) / ε)</strong></p>
          <div class="form-grid">
            <div class="field"><label for="ic-a">a</label><input id="ic-a" type="number" step="any" value="2" /></div>
            <div class="field"><label for="ic-b">b</label><input id="ic-b" type="number" step="any" value="3" /></div>
            <div class="field"><label for="ic-eps">Accuracy ε</label><input id="ic-eps" type="number" step="any" value="0.001" /></div>
          </div>
          <button class="btn btn-amber btn-sm" id="ic-btn">Calculate n</button>
          <div id="ic-output" style="margin-top:12px;"></div>
        </div>
      </div>
    `;

    const exBar = container.querySelector('#roots-examples');
    EXAMPLES.forEach((ex) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-outline btn-sm';
      btn.textContent = ex.label;
      btn.addEventListener('click', () => {
        document.getElementById('roots-expr').value = ex.expr;
        document.getElementById('roots-dexpr').value = ex.dexpr;
        document.getElementById('roots-a').value = ex.a;
        document.getElementById('roots-b').value = ex.b;
        document.getElementById('roots-x0').value = ex.x0;
        document.getElementById('roots-xm1').value = ex.xm1;
        document.getElementById('roots-tol').value = ex.tol;
        setMode(ex.mode);
        solve();
      });
      exBar.appendChild(btn);
    });

    container.querySelectorAll('#roots-tabs .subtab').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });

    document.getElementById('roots-solve-btn').addEventListener('click', solve);
    document.getElementById('roots-reset-btn').addEventListener('click', reset);
    document.getElementById('scan-btn').addEventListener('click', runScanner);
    document.getElementById('ic-btn').addEventListener('click', runIterCount);
    setMode('bisection');
  }

  function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('#roots-tabs .subtab').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    const show = (id, cond) => document.getElementById(id).classList.toggle('hidden', !cond);
    show('field-a', mode === 'bisection' || mode === 'compare');
    show('field-b', mode === 'bisection' || mode === 'compare');
    show('field-dexpr', mode === 'newton' || mode === 'compare');
    show('field-x0', mode === 'newton' || mode === 'secant' || mode === 'compare');
    show('field-xm1', mode === 'secant');
  }

  function reset() {
    ['roots-expr', 'roots-dexpr', 'roots-a', 'roots-b', 'roots-xm1', 'roots-x0'].forEach((id) => (document.getElementById(id).value = ''));
    document.getElementById('roots-tol').value = '0.1';
    document.getElementById('roots-maxiter').value = '50';
    document.getElementById('roots-output').innerHTML = '';
    document.getElementById('scan-output').innerHTML = '';
    document.getElementById('ic-output').innerHTML = '';
  }

  function buildTableHTML(res) {
    if (!res.rows || !res.rows.length) return '';
    const lastIdx = res.rows.length - 1;
    if (res.method === 'Bisection') {
      const body = res.rows.map((r, idx) => {
        const cls = idx === lastIdx && res.converged ? 'converged-row' : '';
        const signCls = r.fx >= 0 ? 'sign-pos' : 'sign-neg';
        return `<tr class="${cls}"><td>${r.n}</td><td>${fmt(r.a, 5)}</td><td>${fmt(r.b, 5)}</td><td>${fmt(r.xn, 5)}</td><td>${r.error === null ? '—' : fmt(r.error, 3)}</td><td class="${signCls}">${r.sign} (${fmt(r.fx, 4)})</td></tr>`;
      }).join('');
      return `<div class="table-wrap"><table class="lab-table"><thead><tr><th>n</th><th>a</th><th>b</th><th>x_n = (a+b)/2</th><th>Error %</th><th>f(x_n)</th></tr></thead><tbody>${body}</tbody></table></div>`;
    }
    if (res.method === 'Newton-Raphson') {
      const body = res.rows.map((r, idx) => {
        const cls = idx === lastIdx && res.converged ? 'converged-row' : '';
        return `<tr class="${cls}"><td>${r.n}</td><td>${fmt(r.xn, 6)}</td><td>${r.error === null ? '—' : fmt(r.error, 4)}</td><td>${Math.abs(r.fx) < 1e-6 ? '≈ 0' : fmt(r.fx, 5)}</td><td>${fmt(r.dfx, 4)}</td></tr>`;
      }).join('');
      return `<div class="table-wrap"><table class="lab-table"><thead><tr><th>n</th><th>x_n</th><th>Error %</th><th>f(x_n)</th><th>f′(x_n)</th></tr></thead><tbody>${body}</tbody></table></div>`;
    }
    const body = res.rows.map((r, idx) => {
      const cls = idx === lastIdx && res.converged ? 'converged-row' : '';
      return `<tr class="${cls}"><td>${r.n}</td><td>${fmt(r.xn, 6)}</td><td>${r.error === null ? '—' : fmt(r.error, 4)}</td><td>${Math.abs(r.fx) < 1e-6 ? '≈ 0' : fmt(r.fx, 5)}</td></tr>`;
    }).join('');
    return `<div class="table-wrap"><table class="lab-table"><thead><tr><th>n</th><th>x_n</th><th>Error %</th><th>f(x_n)</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }

  async function solve() {
    const out = document.getElementById('roots-output');
    const expr = document.getElementById('roots-expr').value;
    const payload = {
      mode: currentMode,
      expr,
      dexpr: document.getElementById('roots-dexpr').value,
      a: document.getElementById('roots-a').value,
      b: document.getElementById('roots-b').value,
      xm1: document.getElementById('roots-xm1').value,
      x0: document.getElementById('roots-x0').value,
      tol: document.getElementById('roots-tol').value,
      maxIter: parseInt(document.getElementById('roots-maxiter').value, 10) || 50,
    };

    const res = await API.postJSON('/api/roots/solve', payload);

    if (currentMode === 'compare') {
      if (res.error) {
        out.innerHTML = `<div class="alert alert-error">${res.error}</div>`;
        return;
      }
      renderCompareResult(out, res, expr, payload.a, payload.b, payload.tol);
      return;
    }

    if (res.error && (!res.rows || res.rows.length === 0)) {
      out.innerHTML = `<div class="alert alert-error"><strong>${res.method || 'Error'}:</strong> ${res.error}</div>`;
      return;
    }

    let html = '<div class="card">';
    if (res.error) {
      html += `<div class="alert alert-error"><strong>Failure Detected:</strong> ${res.error}</div>`;
    } else if (res.warning) {
      html += `<div class="alert alert-warning">${res.warning}</div>`;
    } else {
      html += `<div class="result-banner"><span>${res.method} Converged ⇒ Root ≈ ${fmt(res.root, 6)}</span><span>Iterations: ${res.iterations} &nbsp;|&nbsp; Final Error: ${res.finalError === null ? '0' : fmt(res.finalError, 4)}%</span></div>`;
    }
    if (res.autoDeriv) html += `<div class="alert alert-info">Using automatic numerical derivative for f′(x) in Python.</div>`;
    html += `<h3 class="card-title">Step-by-Step Iteration Table (${res.method})</h3>${buildTableHTML(res)}`;
    html += `<div class="charts-grid"><div class="chart-box"><canvas id="roots-fn-chart"></canvas></div><div class="chart-box"><canvas id="roots-err-chart"></canvas></div></div></div>`;
    out.innerHTML = html;

    const markers = [];
    if (Number.isFinite(res.root) && res.rows && res.rows.length) {
      const last = res.rows[res.rows.length - 1];
      markers.push({ x: res.root, y: last.fx, color: Charts.PALETTE.coral, label: `Root ≈ ${fmt(res.root, 4)}` });
    }
    Charts.drawXYChart(document.getElementById('roots-fn-chart'), {
      title: `Function Plot: f(x) = ${expr}`,
      xLabel: 'x', yLabel: 'f(x)',
      series: [{ label: 'f(x)', data: res.curve || [], color: Charts.PALETTE.navy }],
      markers,
    });
    const errPts = (res.rows || []).filter((r) => r.error !== null && r.error > 0).map((r) => ({ x: r.n, y: r.error }));
    Charts.drawXYChart(document.getElementById('roots-err-chart'), {
      title: `Convergence: Relative Error % vs Iteration (${res.method})`,
      xLabel: 'Iteration (n)', yLabel: 'Error % (log scale)', yLog: true,
      series: [{ label: 'Error %', data: errPts, color: Charts.PALETTE.teal, showPoints: true }],
    });
  }

  function renderCompareResult(out, cmp, expr, a, b, tol) {
    const methods = [
      { label: 'Bisection', color: Charts.PALETTE.navy, res: cmp.bisection },
      { label: 'Newton-Raphson', color: Charts.PALETTE.teal, res: cmp.newton },
      { label: 'Secant', color: Charts.PALETTE.amber, res: cmp.secant },
    ];
    const summaryRows = methods.map((m) => {
      const r = m.res;
      const status = r.converged ? '<span class="badge badge-teal">Converged</span>' : '<span class="badge badge-coral">Failed / Stopped</span>';
      return `<tr><td><strong>${m.label}</strong></td><td>${status}</td><td>${r.root !== null && Number.isFinite(r.root) ? fmt(r.root, 6) : '—'}</td><td>${r.iterations ?? '—'}</td><td>${r.finalError !== null && r.finalError !== undefined ? fmt(r.finalError, 4) + '%' : '—'}</td><td>${r.elapsedMs !== undefined ? r.elapsedMs.toFixed(3) + ' ms' : '—'}</td></tr>`;
    }).join('');
    const notes = methods.filter((m) => m.res.error).map((m) => `<div class="alert alert-warning"><strong>${m.label}:</strong> ${m.res.error}</div>`).join('');

    out.innerHTML = `
      <div class="card">
        <div class="result-banner navy"><span>3-Method Comparison on f(x) = ${expr}</span><span>Interval [${a}, ${b}] &nbsp;|&nbsp; Tolerance &lt; ${tol}%</span></div>
        ${notes}
        <h3 class="card-title">Comparison Summary Table</h3>
        <div class="table-wrap"><table class="lab-table"><thead><tr><th>Method</th><th>Status</th><th>Root Approx.</th><th>Iterations</th><th>Final Error %</th><th>Python Time</th></tr></thead><tbody>${summaryRows}</tbody></table></div>
        <div class="charts-grid"><div class="chart-box"><canvas id="roots-cmp-log"></canvas></div><div class="chart-box"><canvas id="roots-cmp-bar"></canvas></div></div>
        <details style="margin-top:10px;"><summary style="cursor:pointer;font-weight:700;color:var(--navy);padding:6px 0;">View Full Iteration Tables for All 3 Methods</summary>
          <div style="margin-top:12px;">${methods.map((m) => `<h4 style="margin:12px 0 6px;color:var(--navy);">${m.label}</h4>${buildTableHTML(m.res)}`).join('')}</div>
        </details>
      </div>`;

    Charts.drawXYChart(document.getElementById('roots-cmp-log'), {
      title: 'Error % vs Iteration Number (Log Scale)', xLabel: 'Iteration (n)', yLabel: 'Relative Approx. Error % (log₁₀)', yLog: true,
      series: methods.map((m) => ({ label: m.label, color: m.color, showPoints: true, data: (m.res.rows || []).filter((r) => r.error !== null && r.error > 0).map((r) => ({ x: r.n, y: r.error })) })),
    });
    Charts.drawBarChart(document.getElementById('roots-cmp-bar'), {
      title: 'Iterations Needed (Same Function & Tolerance)', yLabel: 'Iterations',
      bars: methods.map((m) => ({ label: m.label, value: m.res.converged ? m.res.iterations : 0, displayValue: m.res.converged ? m.res.iterations : 'N/A', color: m.color })),
    });
  }

  async function runScanner() {
    const out = document.getElementById('scan-output');
    const res = await API.postJSON('/api/roots/scan', {
      expr: document.getElementById('roots-expr').value,
      start: parseInt(document.getElementById('scan-start').value, 10),
      end: parseInt(document.getElementById('scan-end').value, 10),
    });
    if (res.error) { out.innerHTML = `<div class="alert alert-error">${res.error}</div>`; return; }

    const xCells = res.points.map((p) => `<td>${p.x}</td>`).join('');
    const fCells = res.points.map((p) => `<td>${p.domainError ? 'undef' : fmt(p.fx, 3)}</td>`).join('');
    const sCells = res.points.map((p) => `<td class="${p.sign === '+ve' ? 'sign-pos' : p.sign === '-ve' ? 'sign-neg' : ''}">${p.sign}</td>`).join('');
    const intBadges = res.intervals.length
      ? res.intervals.map((iv) => `<button class="btn btn-outline btn-sm use-interval-btn" data-a="${iv.a}" data-b="${iv.b}">Use [${iv.a}, ${iv.b}]</button>`).join(' ')
      : '<span class="muted">No sign changes found.</span>';
    const exactMsg = res.exactRoots.length ? `<div class="alert alert-success" style="margin-top:8px;">Exact integer root(s): x = ${res.exactRoots.join(', ')}</div>` : '';

    out.innerHTML = `<div class="table-wrap"><table class="lab-table"><tbody><tr><th class="row-header">x</th>${xCells}</tr><tr><th class="row-header">f(x)</th>${fCells}</tr><tr><th class="row-header">Sign</th>${sCells}</tr></tbody></table></div><div><strong>Sign-change intervals:</strong> ${intBadges}</div>${exactMsg}`;
    out.querySelectorAll('.use-interval-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const aVal = parseFloat(btn.dataset.a), bVal = parseFloat(btn.dataset.b);
        document.getElementById('roots-a').value = aVal;
        document.getElementById('roots-b').value = bVal;
        document.getElementById('roots-xm1').value = aVal;
        document.getElementById('roots-x0').value = (aVal + bVal) / 2;
      });
    });
  }

  async function runIterCount() {
    const out = document.getElementById('ic-output');
    const res = await API.postJSON('/api/roots/iter-count', {
      a: document.getElementById('ic-a').value,
      b: document.getElementById('ic-b').value,
      eps: document.getElementById('ic-eps').value,
    });
    if (res.error) { out.innerHTML = `<div class="alert alert-error">${res.error}</div>`; return; }
    out.innerHTML = `<div class="formula-box">n ≥ log₂((${res.b} − ${res.a}) / ${res.epsilon}) = <strong>${fmt(res.raw, 4)}</strong><br/>⇒ Required iterations: <strong>n = ${res.required}</strong></div>`;
  }

  NumLab.RootsUI = { init };
})(window);
