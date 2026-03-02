const API_BASE = "http://localhost:8000";

const sections = document.querySelectorAll(".section");
const navItems = document.querySelectorAll(".nav-item");
const healthBadge = document.getElementById("health-badge");
const postureChip = document.getElementById("posture-chip");
const metricChainLength = document.getElementById("metric-chain-length");
const metricChainValid = document.getElementById("metric-chain-valid");
const metricThreatScore = document.getElementById("metric-threat-score");
const chainVisual = document.getElementById("chain-visual");
const trendChart = document.getElementById("trend-chart");
const analystSummary = document.getElementById("analyst-summary");
const roleSelect = document.getElementById("role-select");
const architectureModal = document.getElementById("architecture-modal");
const closeArchitectureBtn = document.getElementById("close-architecture");
const exportBtn = document.getElementById("btn-export");
const architectureBtn = document.getElementById("btn-architecture");
const txForm = document.getElementById("tx-form");
const txResult = document.getElementById("tx-result");
const alertsList = document.getElementById("alerts-list");
const encryptedSamples = document.getElementById("encrypted-samples");
const refreshChainBtn = document.getElementById("refresh-chain");
const scenarioButtons = document.querySelectorAll("[data-scenario]");
const alertFilterButtons = document.querySelectorAll("[data-alert-filter]");
const activityLogEl = document.getElementById("activity-log");

const alertsState = [];
const encryptedState = [];
const scoresState = [];
const activityLogState = [];
let alertsFilter = "all";
let currentRole = "analyst";

const policy = {
  threshold: 0.6,
};

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const sectionId = btn.getAttribute("data-section");
    navItems.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    sections.forEach((s) => {
      s.classList.toggle("active", s.id === sectionId);
    });
  });
});

async function fetchJSON(url, options) {
  try {
    const res = await fetch(url, {
      ...(options || {}),
      headers: {
        "Content-Type": "application/json",
        ...(options && options.headers),
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("API error:", err);
    throw err;
  }
}

async function loadHealth() {
  try {
    const data = await fetchJSON(`${API_BASE}/api/health`);
    healthBadge.innerHTML = `
      <span class="dot dot-ok"></span>
      <span>Backend: Online · Blocks ${data.chain_length}</span>
    `;
    metricChainLength.textContent = data.chain_length;
    metricChainValid.textContent = data.chain_valid ? "Valid" : "Invalid";
    // When only health is known, keep posture at baseline.
    updatePostureFromScore(NaN);
  } catch (err) {
    healthBadge.innerHTML = `
      <span class="dot dot-bad"></span>
      <span>Backend: Offline</span>
    `;
    metricChainLength.textContent = "-";
    metricChainValid.textContent = "Unknown";
  }
}

function updatePostureFromScore(score) {
  if (!postureChip) return;

  // Reset classes
  postureChip.classList.remove("posture-elevated", "posture-critical");

  if (!Number.isFinite(score)) {
    postureChip.querySelector("span:nth-child(2)").textContent =
      "Security posture: Baseline";
    return;
  }

  let label = "Security posture: Stable";
  if (score >= 0.8) {
    label = "Security posture: Critical";
    postureChip.classList.add("posture-critical");
  } else if (score >= 0.5) {
    label = "Security posture: Elevated";
    postureChip.classList.add("posture-elevated");
  }

  postureChip.querySelector("span:nth-child(2)").textContent = label;
}

async function loadBlocks() {
  try {
    const data = await fetchJSON(`${API_BASE}/api/blocks`);
    chainVisual.innerHTML = "";
    data.blocks.forEach((block) => {
      const threat = block.data.threat;
      const node = document.createElement("div");
      node.className = "block-node";
      const scoreValue =
        threat && typeof threat.anomaly_score === "number"
          ? threat.anomaly_score
          : null;
      const isThreat =
        scoreValue != null && Number.isFinite(scoreValue)
          ? scoreValue >= policy.threshold
          : false;
      const threatClass = isThreat ? "bad" : "ok";
      const threatLabel = isThreat ? "Threat" : "Normal";
      const score = scoreValue != null ? scoreValue.toFixed(2) : "—";

      node.innerHTML = `
        <div class="block-index">Block #${block.index}</div>
        <div class="block-hash">${block.hash.slice(0, 16)}...</div>
        <div class="block-hash">Prev: ${block.previous_hash.slice(0, 8)}...</div>
        <div class="block-threat ${threatClass}">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <span>${threatLabel} · ${score}</span>
        </div>
      `;
      node.addEventListener("click", () => showBlockDetails(block));
      chainVisual.appendChild(node);
    });
  } catch (err) {
    chainVisual.innerHTML = "<p>Unable to load blocks. Start backend first.</p>";
  }
}

function renderAlerts() {
  if (!alertsState.length) {
    alertsList.classList.add("empty");
    alertsList.innerHTML =
      "<p>AI will surface anomalies here as you submit transactions.</p>";
    return;
  }
  alertsList.classList.remove("empty");
  alertsList.innerHTML = "";
  const filtered = alertsState.filter((alert) => {
    if (alertsFilter === "threats") return alert.isThreat;
    if (alertsFilter === "normal") return !alert.isThreat;
    return true;
  });

  filtered.slice().reverse().forEach((alert) => {
    const item = document.createElement("div");
    item.className = "alert-item";
    item.innerHTML = `
      <div class="alert-main">
        <div class="alert-title">${alert.title}</div>
        <div class="alert-meta">${alert.subtitle}</div>
      </div>
      <div class="alert-score">${alert.score.toFixed(2)}</div>
    `;
    alertsList.appendChild(item);
  });
}

function renderEncrypted() {
  if (!encryptedState.length) {
    encryptedSamples.classList.add("empty");
    encryptedSamples.innerHTML =
      "<p>Submit a transaction from the Transactions tab to see encrypted payloads.</p>";
    return;
  }
  encryptedSamples.classList.remove("empty");
  encryptedSamples.innerHTML = "";
  encryptedState.slice().reverse().forEach((sample) => {
    const chip = document.createElement("div");
    chip.className = "cipher-chip";
    chip.textContent = sample.token.slice(0, 96) + "...";
    encryptedSamples.appendChild(chip);
  });
}

function renderTrend() {
  if (!trendChart) return;

  trendChart.innerHTML = "";
  const lastTen = scoresState.slice(-10);
  const maxBars = 10;
  const bars = lastTen.length ? lastTen : new Array(maxBars).fill(null);

  bars.forEach((score) => {
    const bar = document.createElement("div");
    bar.className = "trend-bar";

    if (score == null) {
      bar.classList.add("empty");
      bar.style.height = "10%";
    } else {
      const clamped = Math.max(0, Math.min(1, score));
      const height = 20 + clamped * 70;
      bar.style.height = `${height}%`;

      if (clamped >= 0.8) {
        bar.classList.add("high");
      } else if (clamped >= 0.5) {
        bar.classList.add("mid");
      }
    }

    trendChart.appendChild(bar);
  });

  renderAnalystSummary();
}

function renderAnalystSummary() {
  if (!analystSummary) return;

  if (!alertsState.length) {
    analystSummary.textContent =
      "No transactions yet. AI is waiting for traffic to profile.";
    return;
  }

  const lastTen = alertsState.slice(-10);
  const total = lastTen.length;
  const threats = lastTen.filter((a) => a.isThreat).length;

  if (threats === 0) {
    analystSummary.textContent = `All ${total} recent transactions look normal. Security posture is stable.`;
  } else if (threats <= 2) {
    analystSummary.textContent = `${threats} elevated anomalies out of ${total} recent transactions. Recommended: monitor closely.`;
  } else {
    analystSummary.textContent = `${threats} critical or repeated anomalies in the last ${total} transactions. Recommended: investigate suspicious nodes immediately.`;
  }
}

function showBlockDetails(block) {
  const detailsEl = document.getElementById("tx-result");
  if (!detailsEl || !block || !block.data) return;

  // Reuse analysis card to show details when on dashboard.
  const threat = block.data.threat;
  const scoreValue =
    threat && typeof threat.anomaly_score === "number"
      ? threat.anomaly_score
      : null;
  const isThreat =
    scoreValue != null && Number.isFinite(scoreValue)
      ? scoreValue >= policy.threshold
      : false;
  const scoreText = scoreValue != null ? scoreValue.toFixed(2) : "—";
  const pillClass = isThreat ? "pill-bad" : "pill-ok";
  const pillLabel = isThreat ? "Threat Detected" : "Normal";

  const sender = block.data.sender ?? "-";
  const receiver = block.data.receiver ?? "-";
  const amount = block.data.amount ?? "-";

  detailsEl.classList.remove("empty");
  detailsEl.innerHTML = `
    <div class="score">${scoreText}</div>
    <div class="pill ${pillClass}">
      <span>${pillLabel}</span>
    </div>
    <div class="tx-meta">
      Inspecting <strong>Block #${block.index}</strong> · Sender
      <strong>${sender}</strong> → Receiver <strong>${receiver}</strong> · Amount
      <strong>${amount}</strong>.
    </div>
  `;
}

function renderActivityLog() {
  if (!activityLogEl) return;

  if (!activityLogState.length) {
    activityLogEl.classList.add("empty");
    activityLogEl.innerHTML =
      "<p>No activity yet. Submit a scenario from the Transactions tab.</p>";
    return;
  }

  activityLogEl.classList.remove("empty");
  activityLogEl.innerHTML = "";

  activityLogState.slice().reverse().forEach((entry) => {
    const row = document.createElement("div");
    row.className = "activity-entry";
    const scoreClass = entry.isThreat ? "activity-score" : "activity-score ok";
    row.innerHTML = `
      <div class="activity-main">
        <div>${entry.time} · ${entry.sender} → ${entry.receiver}</div>
        <div class="activity-meta">Amount ${entry.amount}</div>
      </div>
      <div class="${scoreClass}">
        ${entry.score.toFixed(2)}
      </div>
    `;
    activityLogEl.appendChild(row);
  });
}

function applyRoleVisibility() {
  const adminEls = document.querySelectorAll(".admin-only");
  adminEls.forEach((el) => {
    el.style.display = currentRole === "admin" ? "" : "none";
  });
}

txForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = new FormData(txForm);
  const payload = {
    sender: formData.get("sender"),
    receiver: formData.get("receiver"),
    amount: Number(formData.get("amount")),
    latency_ms: Number(formData.get("latency_ms")),
    risk_score: Number(formData.get("risk_score")),
    payload: formData.get("payload"),
  };

  txResult.classList.remove("empty");
  txResult.innerHTML = "<p>Submitting transaction...</p>";

  try {
    const data = await fetchJSON(`${API_BASE}/api/transactions`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    const score = data.threat.anomaly_score;
    const isThreat = score >= policy.threshold;
    metricThreatScore.textContent = score.toFixed(2);
    updatePostureFromScore(score);

    scoresState.push(score);
    if (scoresState.length > 50) scoresState.shift();
    renderTrend();

    const pillClass = isThreat ? "pill-bad" : "pill-ok";
    const pillLabel = isThreat ? "Threat Detected" : "Normal";

    txResult.innerHTML = `
      <div class="score">${score.toFixed(2)}</div>
      <div class="pill ${pillClass}">
        <span>${pillLabel}</span>
      </div>
      <div class="tx-meta">
        Sender <strong>${payload.sender}</strong> → Receiver
        <strong>${payload.receiver}</strong> · Amount
        <strong>${payload.amount}</strong> · Latency
        <strong>${payload.latency_ms}ms</strong>.
      </div>
    `;

    const alertEntry = {
      title: isThreat ? "Anomalous transaction detected" : "Normal transaction",
      subtitle: `Sender ${payload.sender} → ${payload.receiver} · Amount ${payload.amount}`,
      score,
      isThreat,
    };
    alertsState.push(alertEntry);
    if (alertsState.length > 10) alertsState.shift();
    renderAlerts();

    const encryptedPayload = data.block.data.encrypted_payload;
    encryptedState.push({ token: encryptedPayload });
    if (encryptedState.length > 6) encryptedState.shift();
    renderEncrypted();

    const logEntry = {
      time: new Date().toLocaleTimeString(),
      sender: payload.sender,
      receiver: payload.receiver,
      amount: payload.amount,
      score,
      isThreat,
    };
    activityLogState.push(logEntry);
    if (activityLogState.length > 40) activityLogState.shift();
    renderActivityLog();

    await loadBlocks();
    await loadHealth();
  } catch (err) {
    txResult.innerHTML =
      "<p>Failed to submit transaction. Make sure the backend is running.</p>";
  }
});

refreshChainBtn.addEventListener("click", () => {
  loadBlocks();
  loadHealth();
});

scenarioButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const scenario = btn.getAttribute("data-scenario");
    scenarioButtons.forEach((b) => b.classList.remove("chip-active"));
    btn.classList.add("chip-active");

    const senderInput = txForm.querySelector('input[name="sender"]');
    const receiverInput = txForm.querySelector('input[name="receiver"]');
    const amountInput = txForm.querySelector('input[name="amount"]');
    const latencyInput = txForm.querySelector('input[name="latency_ms"]');
    const riskInput = txForm.querySelector('input[name="risk_score"]');
    const payloadInput = txForm.querySelector('textarea[name="payload"]');

    if (!senderInput) return;

    if (scenario === "normal") {
      senderInput.value = "web-gateway";
      receiverInput.value = "payments-service";
      amountInput.value = "45.5";
      latencyInput.value = "60";
      riskInput.value = "0.2";
      payloadInput.value =
        "User initiated standard payment from dashboard checkout.";
    } else if (scenario === "spike") {
      senderInput.value = "trading-engine";
      receiverInput.value = "liquidity-pool";
      amountInput.value = "900";
      latencyInput.value = "120";
      riskInput.value = "0.9";
      payloadInput.value =
        "Unusual burst of high-value transfers detected from single node.";
    } else if (scenario === "latency") {
      senderInput.value = "edge-proxy";
      receiverInput.value = "core-router";
      amountInput.value = "60";
      latencyInput.value = "480";
      riskInput.value = "0.6";
      payloadInput.value =
        "Traffic experiencing significant latency spikes across multiple hops.";
    }
  });
});

alertFilterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    alertsFilterButtons.forEach((b) => b.classList.remove("chip-active"));
    btn.classList.add("chip-active");
    alertsFilter = btn.getAttribute("data-alert-filter") || "all";
    renderAlerts();
  });
});

if (roleSelect) {
  roleSelect.addEventListener("change", () => {
    currentRole = roleSelect.value || "analyst";
    applyRoleVisibility();
  });
}

if (architectureBtn && architectureModal) {
  architectureBtn.addEventListener("click", () => {
    architectureModal.classList.add("open");
  });
}

if (closeArchitectureBtn && architectureModal) {
  closeArchitectureBtn.addEventListener("click", () => {
    architectureModal.classList.remove("open");
  });
}

if (architectureModal) {
  architectureModal.addEventListener("click", (e) => {
    if (e.target === architectureModal) {
      architectureModal.classList.remove("open");
    }
  });
}

if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    window.print();
  });
}

loadHealth();
loadBlocks();
renderAlerts();
renderEncrypted();
renderTrend();
renderActivityLog();
applyRoleVisibility();

