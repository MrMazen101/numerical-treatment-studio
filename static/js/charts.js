/**
 * High-DPI Canvas 2D Charting Engine (Zero External Dependencies, 100% Offline)
 * Supports:
 *   - Line / Scatter / Multi-series plots with labeled axes, title, and legend
 *   - Logarithmic Y-axis scale (for Part A error convergence comparison)
 *   - Bar charts (for iteration-count comparisons)
 *   - Integration area plots with shaded trapezoids / parabolic strips
 *   - Function plots with x-axis, root highlight, and interval markers
 */
(function (global) {
  'use strict';

  const NumLab = (global.NumLab = global.NumLab || {});

  const PALETTE = {
    navy: '#152c48',
    teal: '#1f8f82',
    amber: '#e0962d',
    coral: '#d6513c',
    indigo: '#4f63b8',
    grid: '#e4e0d8',
    axis: '#5a6878',
    text: '#1c2b3a',
    bg: '#ffffff',
  };

  function setupCanvas(canvas, cssHeight = 320) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width || 640));
    const height = cssHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function niceTicks(minVal, maxVal, targetCount = 5) {
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) return [0, 1];
    if (minVal === maxVal) {
      const pad = Math.abs(minVal) * 0.2 || 1;
      minVal -= pad;
      maxVal += pad;
    }
    const range = maxVal - minVal;
    const roughStep = range / Math.max(1, targetCount);
    const pow10 = Math.pow(10, Math.floor(Math.log10(roughStep)));
    const frac = roughStep / pow10;
    let niceFrac;
    if (frac <= 1.5) niceFrac = 1;
    else if (frac <= 3) niceFrac = 2;
    else if (frac <= 7) niceFrac = 5;
    else niceFrac = 10;
    const step = niceFrac * pow10;
    const start = Math.floor(minVal / step) * step;
    const end = Math.ceil(maxVal / step) * step;
    const ticks = [];
    for (let v = start; v <= end + step * 0.5; v += step) {
      ticks.push(Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(10)));
      if (ticks.length > 20) break;
    }
    return ticks;
  }

  function formatTick(v) {
    if (Math.abs(v) >= 10000 || (Math.abs(v) > 0 && Math.abs(v) < 0.001)) {
      return v.toExponential(1);
    }
    return Number(v.toFixed(4)).toString();
  }

  function drawTitleAndLegend(ctx, width, title, legendItems) {
    ctx.fillStyle = PALETTE.navy;
    ctx.font = '700 14px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, 18, 12);

    if (legendItems && legendItems.length) {
      ctx.font = '500 12px system-ui, -apple-system, Segoe UI, sans-serif';
      let xCursor = width - 18;
      for (let i = legendItems.length - 1; i >= 0; i--) {
        const item = legendItems[i];
        const textW = ctx.measureText(item.label).width;
        xCursor -= textW;
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'left';
        ctx.fillText(item.label, xCursor, 14);
        xCursor -= 18;
        ctx.fillStyle = item.color;
        if (item.type === 'point') {
          ctx.beginPath();
          ctx.arc(xCursor + 6, 20, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(xCursor, 18, 12, 3.5);
        }
        xCursor -= 14;
      }
    }
  }

  /**
   * General XY Chart supporting lines, scatter points, vertical markers, and optional log Y-axis.
   */
  function drawXYChart(canvas, config) {
    const {
      title = '',
      xLabel = 'x',
      yLabel = 'y',
      yLog = false,
      series = [],
      markers = [],
      shadedPolygons = [],
      height = 330,
    } = config;

    const { ctx, width } = setupCanvas(canvas, height);
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, width, height);

    const pad = { top: 48, right: 24, bottom: 48, left: 68 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    // Collect bounds
    let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    for (const s of series) {
      for (const pt of s.data) {
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
        if (yLog && pt.y <= 0) continue;
        if (pt.x < xMin) xMin = pt.x;
        if (pt.x > xMax) xMax = pt.x;
        if (pt.y < yMin) yMin = pt.y;
        if (pt.y > yMax) yMax = pt.y;
      }
    }
    for (const m of markers) {
      if (Number.isFinite(m.x)) {
        xMin = Math.min(xMin, m.x);
        xMax = Math.max(xMax, m.x);
      }
      if (Number.isFinite(m.y) && (!yLog || m.y > 0)) {
        yMin = Math.min(yMin, m.y);
        yMax = Math.max(yMax, m.y);
      }
    }

    if (!Number.isFinite(xMin) || !Number.isFinite(yMin)) {
      ctx.fillStyle = PALETTE.axis;
      ctx.font = '500 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No plottable data available.', width / 2, height / 2);
      return;
    }

    const xTicks = niceTicks(xMin, xMax, 6);
    const xDomMin = xTicks[0];
    const xDomMax = xTicks[xTicks.length - 1];

    let yTicks, yDomMin, yDomMax;
    if (yLog) {
      const logMin = Math.floor(Math.log10(Math.max(yMin, 1e-12)));
      const logMax = Math.ceil(Math.log10(Math.max(yMax, 1e-10)));
      const adjMax = logMax === logMin ? logMax + 1 : logMax;
      yDomMin = Math.pow(10, logMin);
      yDomMax = Math.pow(10, adjMax);
      yTicks = [];
      for (let e = logMin; e <= adjMax; e++) {
        yTicks.push(Math.pow(10, e));
      }
    } else {
      yTicks = niceTicks(yMin, yMax, 5);
      yDomMin = yTicks[0];
      yDomMax = yTicks[yTicks.length - 1];
    }

    const xToPx = (x) => pad.left + ((x - xDomMin) / (xDomMax - xDomMin || 1)) * plotW;
    const yToPx = (y) => {
      if (yLog) {
        const lMin = Math.log10(yDomMin);
        const lMax = Math.log10(yDomMax);
        const ly = Math.log10(Math.max(y, yDomMin));
        return pad.top + plotH - ((ly - lMin) / (lMax - lMin || 1)) * plotH;
      }
      return pad.top + plotH - ((y - yDomMin) / (yDomMax - yDomMin || 1)) * plotH;
    };

    // Gridlines & tick labels
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.fillStyle = PALETTE.axis;
    ctx.font = '11px system-ui, sans-serif';

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const yt of yTicks) {
      const py = yToPx(yt);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();
      const label = yLog ? `10^${Math.round(Math.log10(yt))}` : formatTick(yt);
      ctx.fillText(label, pad.left - 8, py);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const xt of xTicks) {
      const px = xToPx(xt);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();
      ctx.fillText(formatTick(xt), px, pad.top + plotH + 6);
    }

    // Clip plot region
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    // Zero axes if visible
    if (!yLog && yDomMin < 0 && yDomMax > 0) {
      const y0 = yToPx(0);
      ctx.strokeStyle = '#9aa5b1';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(pad.left, y0);
      ctx.lineTo(pad.left + plotW, y0);
      ctx.stroke();
    }

    // Shaded polygons (for integration strips)
    for (const poly of shadedPolygons) {
      if (!poly.points || poly.points.length < 3) continue;
      ctx.beginPath();
      poly.points.forEach((pt, idx) => {
        const px = xToPx(pt.x);
        const py = yToPx(pt.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = poly.fill || 'rgba(31, 143, 130, 0.2)';
      ctx.fill();
      if (poly.stroke) {
        ctx.strokeStyle = poly.stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Series (lines & points)
    for (const s of series) {
      const color = s.color || PALETTE.navy;
      if (s.type !== 'scatter') {
        ctx.strokeStyle = color;
        ctx.lineWidth = s.lineWidth || 2.4;
        if (s.dashed) ctx.setLineDash([6, 4]);
        else ctx.setLineDash([]);
        ctx.beginPath();
        let started = false;
        for (const pt of s.data) {
          if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y) || (yLog && pt.y <= 0)) {
            started = false;
            continue;
          }
          const px = xToPx(pt.x);
          const py = yToPx(pt.y);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (s.type === 'scatter' || s.showPoints) {
        for (const pt of s.data) {
          if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y) || (yLog && pt.y <= 0)) continue;
          const px = xToPx(pt.x);
          const py = yToPx(pt.y);
          ctx.beginPath();
          ctx.arc(px, py, s.radius || 4.5, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    // Highlight markers (e.g. root)
    for (const m of markers) {
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) continue;
      const px = xToPx(m.x);
      const py = yToPx(m.y);
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = m.color || PALETTE.coral;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();

    // Axes border
    ctx.strokeStyle = PALETTE.navy;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Axis Labels
    ctx.fillStyle = PALETTE.navy;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(xLabel, pad.left + plotW / 2, height - 6);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    // Legend
    const legendItems = series
      .filter((s) => s.label)
      .map((s) => ({
        label: s.label,
        color: s.color || PALETTE.navy,
        type: s.type === 'scatter' ? 'point' : 'line',
      }));
    for (const m of markers) {
      if (m.label) legendItems.push({ label: m.label, color: m.color || PALETTE.coral, type: 'point' });
    }
    drawTitleAndLegend(ctx, width, title, legendItems);
  }

  /**
   * Bar Chart (used for Iteration Counts comparison like Lab 2 Slide 21 & Lab 3 Slide 17)
   */
  function drawBarChart(canvas, config) {
    const {
      title = '',
      yLabel = 'Iterations',
      bars = [], // [{ label, value, color }]
      height = 290,
    } = config;

    const { ctx, width } = setupCanvas(canvas, height);
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, width, height);

    const pad = { top: 48, right: 24, bottom: 44, left: 58 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(1, ...bars.map((b) => b.value || 0));
    const yTicks = niceTicks(0, maxVal * 1.15, 5);
    const yMax = yTicks[yTicks.length - 1];
    const yToPx = (y) => pad.top + plotH - (y / (yMax || 1)) * plotH;

    // Grid
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.fillStyle = PALETTE.axis;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const yt of yTicks) {
      const py = yToPx(yt);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();
      ctx.fillText(formatTick(yt), pad.left - 8, py);
    }

    // Bars
    const slotW = plotW / Math.max(1, bars.length);
    const barW = Math.min(72, slotW * 0.5);

    bars.forEach((b, idx) => {
      const cx = pad.left + slotW * idx + slotW / 2;
      const val = b.value || 0;
      const topY = yToPx(val);
      const barH = pad.top + plotH - topY;

      ctx.fillStyle = b.color || PALETTE.teal;
      ctx.fillRect(cx - barW / 2, topY, barW, barH);

      // Value above bar
      ctx.fillStyle = PALETTE.navy;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(b.displayValue ?? val), cx, topY - 5);

      // Label below bar
      ctx.fillStyle = PALETTE.text;
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(b.label, cx, pad.top + plotH + 10);
    });

    // Axes
    ctx.strokeStyle = PALETTE.navy;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Y label
    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = PALETTE.navy;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    drawTitleAndLegend(ctx, width, title, []);
  }

  NumLab.Charts = {
    PALETTE,
    drawXYChart,
    drawBarChart,
  };
})(window);
