/* ==========================================================================
   60/120fps Stepless Vector SVG Explorables (Zero DOM Rebuild on Drag)
   Persistent SVG elements + rAF damped spring interpolation + PCHIP splines
   ========================================================================== */

(function () {
  "use strict";

  const demoState = {
    memory: { logN: 8.0, gate: "conformal" },
    dry: { g: 6.0, pi: 0.90, mode: "dry" }
  };

  let activeCleanup = null;

  function api() {
    return window.APSite;
  }

  function clamp(x, lo, hi) {
    return Math.min(hi, Math.max(lo, x));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function setRangeFill(el) {
    if (!el) return;
    const min = parseFloat(el.min);
    const max = parseFloat(el.max);
    const val = parseFloat(el.value);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.setProperty("--fill", pct.toFixed(2) + "%");
  }

  function createAnimator(stepFn) {
    let rafId = null;
    let lastTime = null;
    let destroyed = false;

    function tick(now) {
      if (destroyed) return;
      if (lastTime === null) lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const reduced = api().prefersReducedMotion();
      const k = reduced ? 1 : 1 - Math.exp(-16 * dt);
      const keepGoing = stepFn(k);

      if (keepGoing && !reduced) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTime = null;
      }
    }

    return {
      wake: function () {
        if (destroyed) return;
        if (api().prefersReducedMotion()) {
          stepFn(1);
          return;
        }
        if (rafId === null) {
          lastTime = null;
          rafId = window.requestAnimationFrame(tick);
        }
      },
      destroy: function () {
        destroyed = true;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  }

  /* ------------------------------------------------------------------------
     Monotone Cubic Hermite Spline (PCHIP) for smooth C^1 anchor curves
     ------------------------------------------------------------------------ */
  function buildPchip(xs, ys) {
    const n = xs.length;
    const d = new Array(n).fill(0);
    const h = new Array(n - 1);
    const m = new Array(n - 1);

    for (let i = 0; i < n - 1; i++) {
      h[i] = xs[i + 1] - xs[i];
      m[i] = (ys[i + 1] - ys[i]) / h[i];
    }
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] > 0) {
        const w1 = 2 * h[i] + h[i - 1];
        const w2 = h[i] + 2 * h[i - 1];
        d[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]);
      } else {
        d[i] = 0;
      }
    }
    d[0] = ((2 * h[0] + h[1]) * m[0] - h[0] * m[1]) / (h[0] + h[1]);
    if (d[0] * m[0] <= 0) d[0] = 0;
    else if (Math.abs(d[0]) > 3 * Math.abs(m[0])) d[0] = 3 * m[0];

    d[n - 1] = ((2 * h[n - 2] + h[n - 3]) * m[n - 2] - h[n - 2] * m[n - 3]) / (h[n - 2] + h[n - 3]);
    if (d[n - 1] * m[n - 2] <= 0) d[n - 1] = 0;
    else if (Math.abs(d[n - 1]) > 3 * Math.abs(m[n - 2])) d[n - 1] = 3 * m[n - 2];

    return function evalSpline(x) {
      const xc = clamp(x, xs[0], xs[n - 1]);
      let idx = 0;
      while (idx < n - 2 && xc > xs[idx + 1]) idx++;
      const dx = xc - xs[idx];
      const t = dx / h[idx];
      const t2 = t * t;
      const t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      return h00 * ys[idx] + h10 * h[idx] * d[idx] + h01 * ys[idx + 1] + h11 * h[idx] * d[idx + 1];
    };
  }

  /* ------------------------------------------------------------------------
     DEMO 1: Proactive Memory Recall (Price of Scale, stepless N = 8..2048)
     ------------------------------------------------------------------------ */
  const MEM_X = [3, 4, 5, 6, 7, 8, 9, 10, 11];
  const MEM_FIXED_FA = buildPchip(MEM_X, [0.05, 0.11, 0.21, 0.35, 0.50, 0.64, 0.74, 0.81, 0.87]);
  const MEM_Z_FA     = buildPchip(MEM_X, [0.05, 0.09, 0.15, 0.23, 0.32, 0.41, 0.50, 0.58, 0.66]);
  const MEM_CONF_FA  = buildPchip(MEM_X, [0.06, 0.05, 0.05, 0.05, 0.05, 0.045, 0.045, 0.04, 0.04]);
  const MEM_FIXED_HT = buildPchip(MEM_X, [0.71, 0.73, 0.75, 0.77, 0.80, 0.82, 0.84, 0.86, 0.88]);
  const MEM_Z_HT     = buildPchip(MEM_X, [0.83, 0.77, 0.70, 0.62, 0.54, 0.44, 0.34, 0.25, 0.17]);
  const MEM_CONF_HT  = buildPchip(MEM_X, [0.83, 0.76, 0.69, 0.61, 0.53, 0.45, 0.37, 0.29, 0.22]);
  const MEM_ORAC_HT  = buildPchip(MEM_X, [0.71, 0.62, 0.53, 0.44, 0.35, 0.26, 0.18, 0.12, 0.08]);

  function mountMemory(root) {
    const { t, fmtPct } = api();
    const W = 760, H = 330;
    const padL = 56, padR = 26, padT = 24, padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const xPos = function (logN) { return padL + ((logN - 3) / 8) * plotW; };
    const yPos = function (val) { return padT + (1 - clamp(val, 0, 1)) * plotH; };

    function densePath(fn) {
      const pts = [];
      const steps = 80;
      for (let i = 0; i <= steps; i++) {
        const lx = 3 + (i / steps) * 8;
        pts.push((i === 0 ? "M" : "L") + xPos(lx).toFixed(2) + " " + yPos(fn(lx)).toFixed(2));
      }
      return pts.join(" ");
    }

    const gridLines = [0, 0.25, 0.5, 0.75, 1.0].map(function (v) {
      const y = yPos(v).toFixed(1);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="var(--ap-border)" stroke-width="1" />' +
             '<text x="' + (padL - 10) + '" y="' + (parseFloat(y) + 4) + '" text-anchor="end" fill="var(--ap-muted)" font-family="SF Mono, Menlo, monospace" font-size="11">' + Math.round(v * 100) + "%</text>";
    }).join("");

    const xTicks = [8, 16, 32, 64, 128, 256, 512, 1024, 2048].map(function (nVal) {
      const x = xPos(Math.log2(nVal)).toFixed(1);
      return '<line x1="' + x + '" y1="' + (H - padB) + '" x2="' + x + '" y2="' + (H - padB + 5) + '" stroke="var(--ap-border-mid)" />' +
             '<text x="' + x + '" y="' + (H - padB + 20) + '" text-anchor="middle" fill="var(--ap-muted)" font-family="SF Mono, Menlo, monospace" font-size="11">' + nVal + "</text>";
    }).join("");

    root.innerHTML = [
      '<div class="explorable-top"><span class="explorable-kicker">INTERACTIVE EXPLORABLE · LONGMEMEVAL-M (BGE-SMALL, EXPLICIT)</span></div>',
      '<p class="explorable-intro">' + t("连续拖动记忆库规模 N，观察最大值检验导致的固定阈值误报攀升，以及 Cue-Swap 保形门控如何在无标注状态下把误报维持在 5% 附近。", "Continuously scrub store size N to watch extreme-value false-alarm blowup under fixed thresholds compared with the label-free cue-swap conformal gate.") + "</p>",

      '<div class="explorable-controls-bar">',
      "  <div>",
      '    <div class="control-label-row"><span>' + t("记忆库规模 N", "Store Size N") + '</span><span id="mem-n-val" class="control-value"></span></div>',
      '    <input id="mem-slider" class="ap-range" type="range" min="3" max="11" step="0.001" value="' + demoState.memory.logN + '" />',
      "  </div>",
      "  <div>",
      '    <div class="control-label-row"><span>' + t("门控策略", "Interruption Gate") + "</span></div>",
      '    <div class="choice-pills">',
      '      <button type="button" class="choice-pill" data-gate="fixed">' + t("固定余弦阈值 (5% @ N=8)", "Fixed Cosine (5% @ N=8)") + "</button>",
      '      <button type="button" class="choice-pill" data-gate="zscore">' + t("单线索 z-Score (recall-v1)", "Per-Cue z-Score (recall-v1)") + "</button>",
      '      <button type="button" class="choice-pill is-clay" data-gate="conformal">' + t("Cue-Swap 保形门控", "Cue-Swap Conformal") + "</button>",
      "    </div>",
      "  </div>",
      "</div>",

      '<div class="explorable-stage">',
      '  <div class="stage-header">',
      '    <h3 class="stage-title">' + t("空库误报率与正库命中率随规模 N 的连续缩放曲线", "Continuous Scaling of False-Alarm Rate &amp; Positive Hit Rate") + "</h3>",
      '    <div class="stage-legend">',
      '      <span class="legend-item"><span class="legend-swatch" style="background:var(--ap-clay);"></span>' + t("Cue-Swap 误报", "Cue-Swap FA") + "</span>",
      '      <span class="legend-item"><span class="legend-swatch" style="background:var(--ap-ink);"></span>' + t("固定阈值误报", "Fixed Cosine FA") + "</span>",
      '      <span class="legend-item"><span class="legend-swatch" style="background:var(--ap-slate);"></span>' + t("Cue-Swap 命中率", "Cue-Swap Hit") + "</span>",
      '      <span class="legend-item"><span class="legend-swatch" style="background:var(--ap-sage);"></span>' + t("5%-FA 余弦命中", "5%-FA Cosine Hit") + "</span>",
      "    </div>",
      "  </div>",
      '  <svg class="plot-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Proactive memory scaling plot">',
      gridLines,
      '<line x1="' + padL + '" y1="' + yPos(0.05).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yPos(0.05).toFixed(1) + '" stroke="var(--ap-clay)" stroke-width="1" stroke-dasharray="3 3" opacity="0.55" />',
      xTicks,
      '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (H - padB) + '" stroke="var(--ap-border-mid)" />',
      '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="var(--ap-border-mid)" />',
      '<path d="' + densePath(MEM_ORAC_HT) + '" fill="none" stroke="var(--ap-sage)" stroke-width="1.7" stroke-dasharray="4 3" />',
      '<path d="' + densePath(MEM_CONF_HT) + '" fill="none" stroke="var(--ap-slate)" stroke-width="2.2" />',
      '<path id="mem-path-fixed" d="' + densePath(MEM_FIXED_FA) + '" fill="none" stroke="var(--ap-ink)" stroke-dasharray="6 3" />',
      '<path id="mem-path-z" d="' + densePath(MEM_Z_FA) + '" fill="none" stroke="var(--ap-ochre)" />',
      '<path id="mem-path-conf" d="' + densePath(MEM_CONF_FA) + '" fill="none" stroke="var(--ap-clay)" />',
      '<line id="mem-cursor" y1="' + padT + '" y2="' + (H - padB) + '" stroke="var(--ap-clay)" stroke-width="1.25" stroke-dasharray="3 2" />',
      '<circle id="mem-dot-fa" r="5.5" fill="var(--ap-clay)" stroke="var(--ap-bg)" stroke-width="1.8" />',
      '<circle id="mem-dot-hit" r="4.8" fill="var(--ap-slate)" stroke="var(--ap-bg)" stroke-width="1.6" />',
      '<text x="' + (padL + plotW / 2) + '" y="' + (H - 8) + '" text-anchor="middle" fill="var(--ap-muted)" font-family="SF Mono, Menlo, monospace" font-size="11">' + t("记忆库规模 N（连续对数刻度）", "Memory Store Size N (continuous log2 scale)") + "</text>",
      "  </svg>",
      '  <p id="mem-note" class="stage-footnote"></p>',
      "</div>",

      '<div class="readout-strip">',
      '  <div class="readout-cell"><span class="readout-key">' + t("当前空库误报率", "Null False-Alarm") + '</span><span id="mem-ro-fa" class="readout-val"></span></div>',
      '  <div class="readout-cell"><span class="readout-key">' + t("当前正库命中率", "Positive Hit Rate") + '</span><span id="mem-ro-hit" class="readout-val"></span></div>',
      '  <div class="readout-cell"><span class="readout-key">' + t("单条假阳性上限 p_N", "Per-Item FPR p_N") + '</span><span id="mem-ro-pn" class="readout-val"></span></div>',
      '  <div class="readout-cell"><span class="readout-key">' + t("5%-FA 余弦命中", "5%-FA Cosine Hit") + '</span><span id="mem-ro-orac" class="readout-val"></span></div>',
      "</div>",
      '<div class="formula-box">p_N = 1 − (1 − α)^(1/N) ≈ −ln(1 − α) / N</div>'
    ].join("\n");

    const slider = document.getElementById("mem-slider");
    const valEl = document.getElementById("mem-n-val");
    const pathFixed = document.getElementById("mem-path-fixed");
    const pathZ = document.getElementById("mem-path-z");
    const pathConf = document.getElementById("mem-path-conf");
    const cursor = document.getElementById("mem-cursor");
    const dotFA = document.getElementById("mem-dot-fa");
    const dotHit = document.getElementById("mem-dot-hit");
    const roFA = document.getElementById("mem-ro-fa");
    const roHit = document.getElementById("mem-ro-hit");
    const roPN = document.getElementById("mem-ro-pn");
    const roOrac = document.getElementById("mem-ro-orac");
    const noteEl = document.getElementById("mem-note");

    const anim = {
      logN: demoState.memory.logN,
      wFixed: demoState.memory.gate === "fixed" ? 1 : 0,
      wZ: demoState.memory.gate === "zscore" ? 1 : 0,
      wConf: demoState.memory.gate === "conformal" ? 1 : 0
    };

    function syncGatePills() {
      root.querySelectorAll("[data-gate]").forEach(function (b) {
        b.classList.toggle("is-selected", b.dataset.gate === demoState.memory.gate);
      });
      noteEl.textContent =
        demoState.memory.gate === "fixed"
          ? t("固定余弦阈值在 N=8 时误报为 5%，在 N=2048 时误报升至 87%（tf-idf 为 99%）；高命中率伴随的是几乎每轮都在插话。", "Fixed cosine starts at 5% false alarms at N=8 and rises to 87% at N=2048 (99% for tf-idf); apparent recall comes from speaking constantly.")
          : demoState.memory.gate === "zscore"
            ? t("recall-v1 虽按 √(2 ln 2N) 上调阈值，但词法通道极值尾部按 ln N 线性增长（95% 分位数增速为语义通道的 2.4–2.8 倍），N=2048 时误报仍达 66%。", "recall-v1 scales its threshold like √(2 ln 2N), underestimating the heavier lexical extreme tail and reaching 66% false alarms at N=2048.")
            : t("Cue-Swap 保形门控利用用户自身历史语句作为参照线索计算有限样本 p 值，无需标注即可在 LongMemEval 上将误报控制在 3–6%。", "Cue-swap conformal gating ranks the current cue among earlier user cues on the same store, holding false alarms at 3–6% without labels.");
    }

    const animator = createAnimator(function (k) {
      const tLogN = demoState.memory.logN;
      const tFix = demoState.memory.gate === "fixed" ? 1 : 0;
      const tZ = demoState.memory.gate === "zscore" ? 1 : 0;
      const tConf = demoState.memory.gate === "conformal" ? 1 : 0;

      anim.logN = lerp(anim.logN, tLogN, k);
      anim.wFixed = lerp(anim.wFixed, tFix, k);
      anim.wZ = lerp(anim.wZ, tZ, k);
      anim.wConf = lerp(anim.wConf, tConf, k);

      const N = Math.max(8, Math.round(Math.pow(2, anim.logN)));
      const fa =
        anim.wFixed * MEM_FIXED_FA(anim.logN) +
        anim.wZ * MEM_Z_FA(anim.logN) +
        anim.wConf * MEM_CONF_FA(anim.logN);
      const hit =
        anim.wFixed * MEM_FIXED_HT(anim.logN) +
        anim.wZ * MEM_Z_HT(anim.logN) +
        anim.wConf * MEM_CONF_HT(anim.logN);
      const dispHit =
        anim.wConf * MEM_CONF_HT(anim.logN) +
        (1 - anim.wConf) * MEM_ORAC_HT(anim.logN);
      const oracHit = MEM_ORAC_HT(anim.logN);
      const pN = 1 - Math.pow(0.95, 1 / N);

      const cx = xPos(anim.logN).toFixed(2);
      cursor.setAttribute("x1", cx);
      cursor.setAttribute("x2", cx);
      dotFA.setAttribute("cx", cx);
      dotFA.setAttribute("cy", yPos(fa).toFixed(2));
      dotHit.setAttribute("cx", cx);
      dotHit.setAttribute("cy", yPos(dispHit).toFixed(2));

      pathFixed.setAttribute("stroke-width", (1.3 + 1.5 * anim.wFixed).toFixed(2));
      pathFixed.setAttribute("opacity", (0.45 + 0.55 * anim.wFixed).toFixed(2));
      pathZ.setAttribute("stroke-width", (1.3 + 1.5 * anim.wZ).toFixed(2));
      pathZ.setAttribute("opacity", (0.50 + 0.50 * anim.wZ).toFixed(2));
      pathConf.setAttribute("stroke-width", (1.8 + 1.2 * anim.wConf).toFixed(2));

      valEl.textContent = "N = " + N + " (2^" + anim.logN.toFixed(2) + ")";
      roFA.textContent = fmtPct(fa, 1);
      roFA.classList.toggle("is-clay", fa > 0.12);
      roHit.textContent = fmtPct(hit, 1);
      roPN.textContent = pN.toExponential(2);
      roOrac.textContent = fmtPct(oracHit, 1);

      const err =
        Math.abs(anim.logN - tLogN) +
        Math.abs(anim.wFixed - tFix) +
        Math.abs(anim.wZ - tZ) +
        Math.abs(anim.wConf - tConf);
      return err > 0.0005;
    });

    setRangeFill(slider);
    syncGatePills();
    animator.wake();

    slider.addEventListener("input", function (e) {
      demoState.memory.logN = parseFloat(e.target.value);
      setRangeFill(slider);
      animator.wake();
    });

    root.querySelectorAll("[data-gate]").forEach(function (b) {
      b.addEventListener("click", function () {
        demoState.memory.gate = b.dataset.gate;
        syncGatePills();
        animator.wake();
      });
    });

    return function cleanup() {
      animator.destroy();
    };
  }

  /* ------------------------------------------------------------------------
     DEMO 2: Repetition Loops & DRY-C (Continuous g, pi & mode blend)
     ------------------------------------------------------------------------ */
  function softplus(u) {
    return u > 12 ? u : Math.log(1 + Math.exp(8 * u)) / 8;
  }

  function mountDry(root) {
    const { t, logit } = api();
    const W = 760, H = 330;
    const padL = 56, padR = 26, padT = 24, padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yMax = 16;
    const xPos = function (n) { return padL + ((n - 1) / 23) * plotW; };
    const yPos = function (val) { return padT + (1 - clamp(val, 0, yMax) / yMax) * plotH; };

    const SAMPLES = 96;
    function modelCurve(n) {
      return 1.6 + 9.2 * (1 - Math.exp(-0.22 * (n - 1)));
    }
    const modelPts = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const n = 1 + (i / SAMPLES) * 23;
      modelPts.push((i === 0 ? "M" : "L") + xPos(n).toFixed(2) + " " + yPos(modelCurve(n)).toFixed(2));
    }

    const yTicks = [0, 4, 8, 12, 16].map(function (v) {
      const y = yPos(v).toFixed(1);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="var(--ap-border)" stroke-width="1" />' +
             '<text x="' + (padL - 10) + '" y="' + (parseFloat(y) + 4) + '" text-anchor="end" fill="var(--ap-muted)" font-family="SF Mono, Menlo, monospace" font-size="11">' + v + "</text>";
    }).join("");

    const xTicks = [1, 4, 8, 12, 16, 20, 24].map(function (nVal) {
      const x = xPos(nVal).toFixed(1);
      return '<line x1="' + x + '" y1="' + (H - padB) + '" x2="' + x + '" y2="' + (H - padB + 5) + '" stroke="var(--ap-border-mid)" />' +
             '<text x="' + x + '" y="' + (H - padB + 20) + '" text-anchor="middle" fill="var(--ap-muted)" font-family="SF Mono, Menlo, monospace" font-size="11">n=' + nVal + "</text>";
    }).join("");

    root.innerHTML = [
      '<div class="explorable-top"><span class="explorable-kicker">INTERACTIVE EXPLORABLE · TRUNCATION LOCKING &amp; DRY-C</span></div>',
      '<p class="explorable-intro">' + t("连续调节无断点长度 g 与 top-p 阈值 π，观察模型强化曲线与截断锁死边界的平滑相交。", "Continuously scrub breaker-free run length g and top-p threshold π to watch the lock threshold and escape boundary glide in real time.") + "</p>",

      '<div class="explorable-controls-bar">',
      "  <div>",
      '    <div class="control-label-row"><span>' + t("最长无断点连续长度 g", "Max Breaker-Free Run g") + '</span><span id="dry-g-val" class="control-value"></span></div>',
      '    <input id="dry-g-slider" class="ap-range" type="range" min="2" max="10" step="0.01" value="' + demoState.dry.g + '" />',
      "  </div>",
      "  <div>",
      '    <div class="control-label-row"><span>' + t("Top-p 截断阈值 π", "Top-p Threshold π") + '</span><span id="dry-pi-val" class="control-value"></span></div>',
      '    <input id="dry-pi-slider" class="ap-range" type="range" min="0.75" max="0.95" step="0.001" value="' + demoState.dry.pi + '" />',
      "  </div>",
      "  <div>",
      '    <div class="control-label-row"><span>' + t("解码惩罚方式", "Penalty Mode") + "</span></div>",
      '    <div class="choice-pills">',
      '      <button type="button" class="choice-pill" data-dry-mode="dry">' + t("标准 DRY", "Standard DRY") + "</button>",
      '      <button type="button" class="choice-pill is-clay" data-dry-mode="dryc">' + t("DRY-C (含次数项)", "DRY-C (Count Term)") + "</button>",
      "    </div>",
      "  </div>",
      "</div>",

      '<div class="explorable-stage">',
      '  <div class="stage-header">',
      '    <h3 class="stage-title">' + t("复读强化对数几率曲线 vs. 截断锁死门槛", "Reinforcement Log-Odds Curve vs. Truncation Lock Barrier") + "</h3>",
      '    <div class="stage-legend">',
      '      <span class="legend-item"><span class="legend-swatch" style="background:var(--ap-ink);"></span>' + t("模型对数几率 logit(q_n)", "Model logit(q_n)") + "</span>",
      '      <span class="legend-item"><span class="legend-swatch" style="background:var(--ap-clay);"></span>' + t("锁死门槛 logit(π) + d_n", "Barrier logit(π) + d_n") + "</span>",
      "    </div>",
      "  </div>",
      '  <svg class="plot-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Repetition loop lock plot">',
      yTicks,
      xTicks,
      '<polygon id="dry-lock-band" fill="var(--ap-clay-wash)" />',
      '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (H - padB) + '" stroke="var(--ap-border-mid)" />',
      '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="var(--ap-border-mid)" />',
      '<path d="' + modelPts.join(" ") + '" fill="none" stroke="var(--ap-ink)" stroke-width="2.2" />',
      '<path id="dry-thresh-path" fill="none" stroke="var(--ap-clay)" stroke-width="2.4" />',
      '<circle id="dry-escape-dot" r="5" fill="var(--ap-clay)" stroke="var(--ap-bg)" stroke-width="1.6" style="display:none;" />',
      '<text id="dry-escape-lbl" fill="var(--ap-clay-deep)" font-family="SF Mono, Menlo, monospace" font-size="11" style="display:none;"></text>',
      '<text x="' + (padL + plotW / 2) + '" y="' + (H - 8) + '" text-anchor="middle" fill="var(--ap-muted)" font-family="SF Mono, Menlo, monospace" font-size="11">' + t("循环重复次数 n", "Verbatim Loop Recurrences n") + "</text>",
      "  </svg>",
      '  <p id="dry-note" class="stage-footnote"></p>',
      "</div>",

      '<div class="readout-strip">',
      '  <div class="readout-cell"><span class="readout-key">' + t("DRY 理论封顶 D_g", "DRY Cap D_g") + '</span><span id="dry-ro-cap" class="readout-val"></span></div>',
      '  <div class="readout-cell"><span class="readout-key">' + t("锁死对数几率门槛", "Lock Log-Odds Bar") + '</span><span id="dry-ro-bar" class="readout-val"></span></div>',
      '  <div class="readout-cell"><span class="readout-key">' + t("n=24 状态判定", "State at n=24") + '</span><span id="dry-ro-state" class="readout-val"></span></div>',
      '  <div class="readout-cell"><span class="readout-key">' + t("llama.cpp 自由采样观测", "llama.cpp Free Gen") + '</span><span id="dry-ro-obs" class="readout-val"></span></div>',
      "</div>",
      '<div class="formula-box">logit(q_n) − d_n ≥ logit(π) ⇒ LOCKED · d_DRY ≤ λ b^(g−1−a) vs. d_DRY-C ≥ λ b_c^(n−⌈a\'/L⌉−c_0)</div>'
    ].join("\n");

    const gSlider = document.getElementById("dry-g-slider");
    const piSlider = document.getElementById("dry-pi-slider");
    const gValEl = document.getElementById("dry-g-val");
    const piValEl = document.getElementById("dry-pi-val");
    const threshPath = document.getElementById("dry-thresh-path");
    const lockBand = document.getElementById("dry-lock-band");
    const escDot = document.getElementById("dry-escape-dot");
    const escLbl = document.getElementById("dry-escape-lbl");
    const roCap = document.getElementById("dry-ro-cap");
    const roBar = document.getElementById("dry-ro-bar");
    const roState = document.getElementById("dry-ro-state");
    const roObs = document.getElementById("dry-ro-obs");
    const noteEl = document.getElementById("dry-note");

    const anim = {
      g: demoState.dry.g,
      pi: demoState.dry.pi,
      blend: demoState.dry.mode === "dryc" ? 1 : 0
    };

    function syncDryPills() {
      root.querySelectorAll("[data-dry-mode]").forEach(function (b) {
        b.classList.toggle("is-selected", b.dataset.dryMode === demoState.dry.mode);
      });
    }

    const animator = createAnimator(function (k) {
      const tG = demoState.dry.g;
      const tPi = demoState.dry.pi;
      const tBlend = demoState.dry.mode === "dryc" ? 1 : 0;

      anim.g = lerp(anim.g, tG, k);
      anim.pi = lerp(anim.pi, tPi, k);
      anim.blend = lerp(anim.blend, tBlend, k);

      const lambda = 0.8;
      const b = 1.75;
      const dryCap = anim.g <= 2.3 ? 0 : lambda * Math.pow(b, softplus(anim.g - 3));
      const logitPi = logit(anim.pi);
      const lockMargin = logitPi + dryCap;

      const tPts = [];
      const topPoly = [];
      const botPoly = [];
      let lockedCount = 0;
      let prevDiff = null;
      let prevN = null;
      let escapeN = null;
      let escapeTh = null;

      for (let i = 0; i <= SAMPLES; i++) {
        const n = 1 + (i / SAMPLES) * 23;
        const mLog = modelCurve(n);
        const countPen = n >= 2.2 ? lambda * Math.pow(1.26, Math.max(0, n - 2)) : 0;
        const drycTh = logitPi + Math.max(dryCap, countPen);
        const dryTh = lockMargin;
        const th = lerp(dryTh, drycTh, anim.blend);
        const diff = mLog - th;

        tPts.push((i === 0 ? "M" : "L") + xPos(n).toFixed(2) + " " + yPos(th).toFixed(2));
        if (diff >= 0) {
          topPoly.push(xPos(n).toFixed(2) + "," + yPos(mLog).toFixed(2));
          botPoly.push(xPos(n).toFixed(2) + "," + yPos(th).toFixed(2));
          lockedCount++;
        }
        if (prevDiff !== null && prevDiff >= 0 && diff < 0 && escapeN === null) {
          const frac = prevDiff / (prevDiff - diff);
          escapeN = lerp(prevN, n, frac);
          escapeTh = modelCurve(escapeN);
        }
        prevDiff = diff;
        prevN = n;
      }

      threshPath.setAttribute("d", tPts.join(" "));
      threshPath.setAttribute("stroke-dasharray", anim.blend > 0.5 ? "none" : "6 3");

      if (lockedCount >= 2) {
        lockBand.setAttribute("points", topPoly.concat(botPoly.reverse()).join(" "));
      } else {
        lockBand.setAttribute("points", "");
      }

      if (escapeN !== null && anim.blend > 0.05) {
        const ex = xPos(escapeN).toFixed(2);
        const ey = yPos(escapeTh).toFixed(2);
        escDot.style.display = "";
        escDot.setAttribute("cx", ex);
        escDot.setAttribute("cy", ey);
        escLbl.style.display = "";
        escLbl.setAttribute("x", (parseFloat(ex) + 8).toFixed(1));
        escLbl.setAttribute("y", (parseFloat(ey) - 8).toFixed(1));
        escLbl.textContent = "ESCAPE @ n=" + escapeN.toFixed(1);
      } else {
        escDot.style.display = "none";
        escLbl.style.display = "none";
      }

      const finalLocked = modelCurve(24) >= lerp(lockMargin, logitPi + Math.max(dryCap, lambda * Math.pow(1.26, 22)), anim.blend);

      gValEl.textContent = "g = " + anim.g.toFixed(2) + " tokens";
      piValEl.textContent = "π = " + anim.pi.toFixed(3);
      roCap.textContent = dryCap.toFixed(2);
      roBar.textContent = lockMargin.toFixed(2);
      roState.textContent = finalLocked ? "LOCKED" : "ESCAPED";
      roState.classList.toggle("is-clay", finalLocked);
      roObs.textContent = anim.g <= 7.05 ? t("199/199 死循环 g≤7", "199/199 Loops g≤7") : t("断点稀少 (g≥8)", "Rare (0.2% @ g=8)");

      noteEl.textContent =
        demoState.dry.mode === "dry"
          ? (finalLocked
              ? t("当前 g = " + anim.g.toFixed(2) + " 时 DRY 惩罚封顶为 " + dryCap.toFixed(2) + "，强化曲线超过 " + lockMargin.toFixed(2) + " 后进入陶土橙阴影锁死区。", "At g = " + anim.g.toFixed(2) + ", DRY caps at " + dryCap.toFixed(2) + "; above " + lockMargin.toFixed(2) + ", top-p truncates every escape token.")
              : t("当前 g = " + anim.g.toFixed(2) + " 断点间隔够宽，DRY 惩罚上限达到 " + dryCap.toFixed(2) + "，可保持在模型曲线之上。", "At g = " + anim.g.toFixed(2) + ", the breaker-free span raises DRY cap to " + dryCap.toFixed(2) + ", above the curve."))
          : t("加入 DRY-C 次数惩罚后，无论断点间隔 g 多短，惩罚均随重复次数呈指数增长并在有限步内超越强化曲线。", "With DRY-C enabled, the count term grows exponentially with recurrence count regardless of g, passing the curve in finite steps.");

      const err = Math.abs(anim.g - tG) + Math.abs(anim.pi - tPi) + Math.abs(anim.blend - tBlend);
      return err > 0.0005;
    });

    setRangeFill(gSlider);
    setRangeFill(piSlider);
    syncDryPills();
    animator.wake();

    gSlider.addEventListener("input", function (e) {
      demoState.dry.g = parseFloat(e.target.value);
      setRangeFill(gSlider);
      animator.wake();
    });
    piSlider.addEventListener("input", function (e) {
      demoState.dry.pi = parseFloat(e.target.value);
      setRangeFill(piSlider);
      animator.wake();
    });
    root.querySelectorAll("[data-dry-mode]").forEach(function (b) {
      b.addEventListener("click", function () {
        demoState.dry.mode = b.dataset.dryMode;
        syncDryPills();
        animator.wake();
      });
    });

    return function cleanup() {
      animator.destroy();
    };
  }

  /* ------------------------------------------------------------------------
     Mount / Remount Dispatcher
     ------------------------------------------------------------------------ */
  function mountExplorable() {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    const root = document.getElementById("explorable-root");
    if (!root || !window.APSite) return;
    const kind = root.dataset.explorable;
    if (kind === "memory") activeCleanup = mountMemory(root);
    else if (kind === "dry") activeCleanup = mountDry(root);
  }

  window.addEventListener("ap:change", mountExplorable);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountExplorable);
  } else {
    mountExplorable();
  }
})();
