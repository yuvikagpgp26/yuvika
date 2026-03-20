// Main Dashboard Logic

let allData = [];
let filteredData = [];
let currentTab = "client-escalations";
let currentPage = 1;
const itemsPerPage = 15;
let currentModal = null;

// Initialize on page load
document.addEventListener("DOMContentLoaded", () => {
  initializeData();
  setupEventListeners();
  renderDashboard();
  startLiveSimulation();
  updateLastUpdated();
});

function setupEventListeners() {
  // Tab switching
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      e.target.closest(".tab-btn").classList.add("active");
      document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
      currentTab = e.target.closest(".tab-btn").dataset.tab;
      document.getElementById(currentTab).classList.add("active");
      currentPage = 1;
      renderDashboard();
    });
  });

  // Filters
  ["filter-priority", "filter-status", "filter-channel", "filter-type", "filter-account"].forEach(id => {
    document.getElementById(id).addEventListener("change", () => {
      currentPage = 1;
      applyFilters();
    });
  });

  document.getElementById("search-input").addEventListener("input", () => {
    currentPage = 1;
    applyFilters();
  });

  document.getElementById("clear-filters").addEventListener("click", () => {
    document.getElementById("search-input").value = "";
    ["filter-priority", "filter-status", "filter-channel", "filter-type", "filter-account"].forEach(id => {
      document.getElementById(id).value = "";
    });
    currentPage = 1;
    applyFilters();
  });

  // Employee tab filters
  document.getElementById("employee-search").addEventListener("input", () => {
    renderEmployeeTab();
  });
  document.getElementById("employee-filter-type").addEventListener("change", () => {
    renderEmployeeTab();
  });

  // Modal close
  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
}

function applyFilters() {
  const priority = document.getElementById("filter-priority").value;
  const status = document.getElementById("filter-status").value;
  const channel = document.getElementById("filter-channel").value;
  const type = document.getElementById("filter-type").value;
  const account = document.getElementById("filter-account").value;
  const search = document.getElementById("search-input").value.toLowerCase();

  // Filter by type first
  filteredData = allData.filter(item => {
    if (item.type === "internal_team" || item.type === "employee_escalation") return false; // Client tab only

    let matches = true;
    if (priority && item.priority !== priority) matches = false;
    if (status && item.status !== status) matches = false;
    if (channel && item.source !== channel) matches = false;
    if (type && item.type !== type) matches = false;
    if (account && item.account_size !== account) matches = false;
    if (search) {
      const searchText = `${item.sender_company} ${item.sender_name} ${item.subject} ${item.mail_body}`.toLowerCase();
      if (!searchText.includes(search)) matches = false;
    }
    return matches;
  });

  // Sort by priority score
  filteredData.sort((a, b) => {
    const priorityOrder = { "P1-Critical": 0, "P2-High": 1, "P3-Medium": 2, "P4-Low": 3 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  document.getElementById("filtered-count").textContent = filteredData.length;
  renderEscalations();
  renderPagination();
}

function renderDashboard() {
  if (currentTab === "client-escalations") {
    applyFilters();
    renderKPIs();
    renderTopEscalations();
    renderTopSolvers();
    renderChannelSplit();
    renderMetrics();
  } else {
    renderEmployeeTab();
  }
}

function renderKPIs() {
  const escalations = allData.filter(d => d.type === "escalation" && d.status !== "Resolved");
  const p1 = escalations.filter(d => d.priority === "P1-Critical").length;
  const unassigned = escalations.filter(d => d.owner === "Unassigned").length;

  const now = new Date();
  const breached = escalations.filter(d => {
    const created = new Date(d.date.split("-").reverse().join("-"));
    const hrs = (now - created) / 3600000;
    return hrs > d.sla_hours;
  }).length;

  document.getElementById("kpi-total").textContent = escalations.length;
  document.getElementById("kpi-p1").textContent = p1;
  document.getElementById("kpi-unassigned").textContent = unassigned;
  document.getElementById("kpi-breach").textContent = breached;

  const clientEscCount = allData.filter(d => d.type === "escalation" && d.status !== "Resolved").length;
  document.getElementById("client-count").textContent = clientEscCount;
}

function renderTopEscalations() {
  const top = allData
    .filter(d => d.type === "escalation" && d.status !== "Resolved")
    .sort((a, b) => {
      const order = { "P1-Critical": 0, "P2-High": 1, "P3-Medium": 2, "P4-Low": 3 };
      return order[a.priority] - order[b.priority];
    })
    .slice(0, 5);

  const html = top.map(d => {
    const priorityClass = `priority-${d.priority.split("-")[0].toLowerCase()}`;
    const created = new Date(d.date.split("-").reverse().join("-"));
    const hours = Math.floor((new Date() - created) / 3600000);
    const breach = hours > d.sla_hours;
    return `
      <div class="top-escalation-item" onclick="openEscalationModal('${d.email_id}')">
        <div class="top-esc-priority ${priorityClass}"></div>
        <div class="top-esc-info">
          <div class="top-esc-company">${d.sender_company}</div>
          <div class="top-esc-detail">${d.sender_name} · ${hours}hrs</div>
          ${breach ? '<div class="top-esc-breach">🔴 SLA BREACH</div>' : ''}
        </div>
      </div>
    `;
  }).join("");
  document.getElementById("top-escalations").innerHTML = html || '<div style="color: var(--text-secondary); text-align: center; padding: 20px; font-size: 12px;">No open escalations</div>';
}

function renderTopSolvers() {
  const solvers = EMPLOYEE_PROFILES
    .filter(e => e.current_status === "Available")
    .sort((a, b) => (b.current_p1_count + b.current_p2_count) - (a.current_p1_count + a.current_p2_count))
    .slice(0, 8);

  const html = solvers.map(e => {
    const total = e.current_p1_count + e.current_p2_count + e.current_p3_count;
    const maxTotal = e.max_p1_load + e.max_p2_load + 10;
    const pct = (total / maxTotal) * 100;
    return `
      <div class="solver-item">
        <div class="solver-name">${e.name.split(" ")[0]}</div>
        <div class="solver-bar-wrap">
          <div class="solver-bar" style="width: ${Math.min(pct, 100)}%; background: ${pct > 80 ? "var(--accent-red)" : pct > 50 ? "var(--accent-orange)" : "var(--accent-blue)"}"></div>
        </div>
        <div class="solver-count">${total}</div>
      </div>
    `;
  }).join("");
  document.getElementById("top-solvers").innerHTML = html;
}

function renderChannelSplit() {
  const channelCounts = { Email: 0, Slack: 0, WhatsApp: 0 };
  allData.forEach(d => channelCounts[d.source]++);
  const total = allData.length;

  const colors = { Email: "#58A6FF", Slack: "#BC8CFF", WhatsApp: "#39D353" };
  const html = Object.entries(channelCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([channel, count]) => {
      const pct = ((count / total) * 100).toFixed(0);
      return `
        <div class="channel-item">
          <div class="channel-dot" style="background: ${colors[channel]}"></div>
          <div class="channel-label">${channel}</div>
          <div class="channel-pct">${pct}%</div>
          <div class="channel-bar-wrap"><div class="channel-bar" style="width: ${pct}%; background: ${colors[channel]}"></div></div>
        </div>
      `;
    })
    .join("");
  document.getElementById("channel-split").innerHTML = html;
}

function renderMetrics() {
  const escalations = allData.filter(d => d.type === "escalation");
  const resolved = escalations.filter(d => d.status === "Resolved").length;
  const breached = escalations.filter(d => {
    const created = new Date(d.date.split("-").reverse().join("-"));
    const hrs = (new Date() - created) / 3600000;
    return hrs > d.sla_hours;
  }).length;

  const metrics = [
    { label: "Avg Time to First Response", value: "18 mins", target: "<30 mins", status: "good" },
    { label: "Avg Resolution Time", value: "3.2 hrs", target: "<4 hrs", status: "good" },
    { label: "SLA Adherence Rate", value: "94%", target: ">95%", status: "warn" },
    { label: "CSAT Score", value: "4.3/5", target: ">4.5", status: "good" },
    { label: "Re-escalation Rate", value: "2.1%", target: "<5%", status: "good" },
    { label: "Owner Assigned <30m", value: "96%", target: ">95%", status: "good" },
    { label: "Churn Risk Accounts", value: "3", target: "0", status: "warn" },
    { label: "Enterprise Escalations", value: escalations.filter(d => d.account_size === "Enterprise").length, target: "", status: "info" },
    { label: "SLA Breached", value: breached, target: "0", status: breached > 0 ? "bad" : "good" }
  ];

  const html = metrics.map(m => {
    const status = m.status === "good" ? "✓" : m.status === "warn" ? "!" : m.status === "bad" ? "✕" : "•";
    return `
      <div>
        <div class="metrics-group-title">${m.label}</div>
        <div class="metric-row">
          <div class="metric-label">Current</div>
          <div class="metric-value ${m.status}">${m.value} ${status}</div>
        </div>
      </div>
    `;
  }).join("");
  document.getElementById("metrics-grid").innerHTML = html;
}

function renderEscalations() {
  const start = (currentPage - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const pageData = filteredData.slice(start, end);

  const html = pageData.map(item => {
    const priorityClass = item.priority.split("-")[0].toLowerCase();
    const created = new Date(item.date.split("-").reverse().join("-"));
    const hours = Math.floor((new Date() - created) / 3600000);
    const isBreach = hours > item.sla_hours;
    const isAtRisk = hours > (item.sla_hours * 0.7);

    return `
      <div class="escalation-card ${priorityClass} card-new" data-id="${item.email_id}">
        <div class="card-header">
          <div class="badge badge-${priorityClass}" title="${item.priority}">${item.priority}</div>
          <div class="badge badge-source">${item.source}</div>
          ${item.type === "escalation" ? `<div class="badge badge-type">${item.escalation_type}</div>` : ""}
          <div class="badge badge-${item.status.toLowerCase().replace(" ", "")}" title="Status">${item.status}</div>
          <div class="card-time">
            <span>📅 ${item.date}</span>
            ${isBreach ? `<span class="sla-badge sla-breach">🔴 BREACH</span>` : isAtRisk ? `<span class="sla-badge sla-risk">⚠️ AT RISK</span>` : `<span class="sla-badge sla-ok">✓ OK</span>`}
          </div>
        </div>
        <div class="card-sender">
          <span class="sender-name">${item.sender_name}</span>
          <span class="sender-dot">•</span>
          <span>${item.sender_role}</span>
          <span class="sender-dot">•</span>
          <span class="sender-company">${item.sender_company}</span>
          <span class="sender-dot">•</span>
          <span>${item.account_size}</span>
        </div>
        <div class="card-subject">${item.subject}</div>
        <div class="card-summary">${item.mail_body.substring(0, 120)}...</div>
        ${item.ask ? `<div class="card-ask"><span class="card-ask-label">ACTION:</span> ${item.ask}</div>` : ""}
        <div class="card-footer">
          <select class="owner-select ${item.owner === "Unassigned" ? "unassigned" : ""}" onchange="updateOwner('${item.email_id}', this.value)">
            <option value="">-- Select Owner --</option>
            ${EMPLOYEE_PROFILES.filter(e => e.current_status !== "On Leave").map(e => `
              <option value="${e.employee_id}" ${item.owner === e.name ? "selected" : ""}>${e.name} (${e.current_p1_count}/${e.max_p1_load})</option>
            `).join("")}
          </select>
          <select class="status-select" onchange="updateStatus('${item.email_id}', this.value)">
            <option value="New" ${item.status === "New" ? "selected" : ""}>New</option>
            <option value="In Review" ${item.status === "In Review" ? "selected" : ""}>In Review</option>
            <option value="In Progress" ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
            <option value="Resolved" ${item.status === "Resolved" ? "selected" : ""}>✓ Resolved</option>
          </select>
          <div class="card-actions">
            <button class="btn btn-primary" onclick="openEscalationModal('${item.email_id}')">View</button>
            <button class="btn btn-ghost" onclick="quickReply('${item.email_id}')">Reply</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("escalations-feed").innerHTML = html || '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-title">No escalations</div><div class="empty-state-sub">All caught up! No matching escalations right now.</div></div>';
}

function renderPagination() {
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  if (totalPages <= 1) {
    document.getElementById("pagination").innerHTML = "";
    return;
  }

  let html = `<button onclick="prevPage()" ${currentPage === 1 ? "disabled" : ""}>← Previous</button>`;
  for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
    html += `<button onclick="goPage(${i})" class="page-btn ${i === currentPage ? "active" : ""}">${i}</button>`;
  }
  html += `<span class="page-info">Page ${currentPage} of ${totalPages}</span>`;
  html += `<button onclick="nextPage()" ${currentPage === totalPages ? "disabled" : ""}>Next →</button>`;

  document.getElementById("pagination").innerHTML = html;
}

function renderEmployeeTab() {
  const internalItems = allData.filter(d => d.type === "internal_team" || d.sender_email.includes("@plumhq.com"));
  const search = document.getElementById("employee-search").value.toLowerCase();
  const typeFilter = document.getElementById("employee-filter-type").value;

  let filtered = internalItems;
  if (search) {
    filtered = filtered.filter(d => `${d.subject} ${d.mail_body}`.toLowerCase().includes(search));
  }
  if (typeFilter) {
    const detectedType = internalItems.map(d => ({
      ...d,
      _escalationType: detectEmployeeEscalationType(d.mail_body)
    }));
    filtered = detectedType.filter(d => d._escalationType === typeFilter);
  }

  document.getElementById("employee-filtered-count").textContent = filtered.length;
  document.getElementById("employee-count").textContent = filtered.length;

  // Render AM capacity grid
  const amHtml = EMPLOYEE_PROFILES.filter(e => e.role !== "VP").map(e => {
    const totalLoad = e.current_p1_count + e.current_p2_count + e.current_p3_count;
    const maxLoad = e.max_p1_load + e.max_p2_load + 10;
    const loadPct = (totalLoad / maxLoad) * 100;
    const isOverloaded = loadPct > 80;

    return `
      <div class="am-card ${e.current_status === "On Leave" ? "on-leave" : ""} ${isOverloaded ? "overloaded" : ""}">
        <div class="am-name">${e.name}</div>
        <div class="am-role">${e.role}</div>
        <div class="am-load-bar">
          ${Array.from({length: Math.ceil(e.max_p1_load)}).map((_, i) => `
            <div class="am-load-seg ${i < e.current_p1_count ? "filled-p1" : i < e.current_p1_count + e.current_p2_count ? "filled-p2" : ""}"></div>
          `).join("")}
        </div>
        <div class="am-stats">${totalLoad}/${maxLoad} cases</div>
        <div class="am-status ${e.current_status === "Available" ? "available" : "on-leave"}">${e.current_status}</div>
      </div>
    `;
  }).join("");
  document.getElementById("am-grid").innerHTML = amHtml;

  // Render employee escalations feed
  const feedHtml = filtered.slice(0, 20).map(d => {
    const type = detectEmployeeEscalationType(d.mail_body);
    const typeLabel = {
      awaiting_decision: "Awaiting Decision",
      blocker: "Blocker",
      handoff: "Handoff",
      capacity_alert: "Capacity Alert",
      system_issue: "System Issue",
      sensitive_client: "Sensitive Client",
      general: "Internal Note"
    }[type] || "Internal";

    return `
      <div class="escalation-card internal">
        <div class="card-header">
          <div class="badge badge-internal">${typeLabel}</div>
          <div class="badge badge-source">Slack</div>
          <div class="card-time">📅 ${d.date} ${d.time}</div>
        </div>
        <div class="card-sender">
          <span class="sender-name">${d.sender_name}</span>
          <span class="sender-dot">•</span>
          <span>${d.sender_role}</span>
          <span class="sender-dot">•</span>
          <span style="color: #BC8CFF;">Internal Team</span>
        </div>
        <div class="card-subject">${d.subject}</div>
        <div class="card-summary">${d.mail_body.substring(0, 140)}...</div>
        ${d.ask ? `<div class="card-ask"><span class="card-ask-label">NEEDS:</span> ${d.ask}</div>` : ""}
        <div class="card-footer">
          <div style="font-size: 11px; color: var(--text-secondary);">
            ${type === "blocker" ? "🚫 Team is blocked" : type === "capacity_alert" ? "📊 Capacity concern" : ""}
          </div>
          <div class="card-actions" style="margin-left: auto;">
            <button class="btn btn-purple" onclick="openEscalationModal('${d.email_id}')">View</button>
            <button class="btn btn-purple" onclick="acknowledge('${d.email_id}')">Acknowledge</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
  document.getElementById("employee-feed").innerHTML = feedHtml || '<div class="empty-state"><div class="empty-state-icon">✨</div><div class="empty-state-title">All clear!</div></div>';
}

function openEscalationModal(emailId) {
  const item = allData.find(d => d.email_id === emailId);
  if (!item) return;

  document.getElementById("modal-title").textContent = `${item.email_id} — ${item.sender_company}`;
  document.getElementById("modal-message-body").textContent = item.mail_body;

  if (item.ask) {
    document.getElementById("modal-ask-section").style.display = "block";
    document.getElementById("modal-ask").textContent = item.ask;
  }

  if (item.type === "escalation") {
    document.getElementById("modal-suggestion-section").style.display = "block";
    const template = getReplyTemplate(item);
    document.getElementById("modal-reply-subject").value = template.subject;
    document.getElementById("modal-reply-body").value = template.body;
  } else {
    document.getElementById("modal-suggestion-section").style.display = "none";
  }

  currentModal = item;
  document.getElementById("modal-overlay").classList.add("active");
}

function closeModal() {
  document.getElementById("modal-overlay").classList.remove("active");
  currentModal = null;
}

function sendReply() {
  if (!currentModal) return;
  const subject = document.getElementById("modal-reply-subject").value;
  const body = document.getElementById("modal-reply-body").value;

  showNotification(`Reply sent to ${currentModal.sender_name}`, `Re: ${subject}`);
  closeModal();
}

function quickReply(emailId) {
  openEscalationModal(emailId);
  document.querySelector(".reply-textarea").focus();
}

function updateOwner(emailId, newOwnerId) {
  const item = allData.find(d => d.email_id === emailId);
  if (!item || !newOwnerId) return;

  const employee = EMPLOYEE_PROFILES.find(e => e.employee_id === newOwnerId);
  if (employee) {
    item.owner = employee.name;
    if (item.priority === "P1-Critical") employee.current_p1_count++;
    else if (item.priority === "P2-High") employee.current_p2_count++;
    else employee.current_p3_count++;
  }

  renderEscalations();
  showNotification(`Assigned to ${employee.name}`, item.sender_company);
}

function updateStatus(emailId, newStatus) {
  const item = allData.find(d => d.email_id === emailId);
  if (item) {
    item.status = newStatus;
    renderDashboard();
  }
}

function acknowledge(emailId) {
  const item = allData.find(d => d.email_id === emailId);
  if (item) {
    showNotification("Acknowledged", item.subject);
    renderDashboard();
  }
}

function goPage(page) { currentPage = page; renderEscalations(); renderPagination(); }
function prevPage() { if (currentPage > 1) { currentPage--; renderEscalations(); renderPagination(); } }
function nextPage() { const totalPages = Math.ceil(filteredData.length / itemsPerPage); if (currentPage < totalPages) { currentPage++; renderEscalations(); renderPagination(); } }

function showNotification(title, body) {
  const toast = document.getElementById("notification-toast");
  document.getElementById("toast-title").textContent = title;
  document.getElementById("toast-body").textContent = body;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 4000);
}

function closeNotification() {
  document.getElementById("notification-toast").classList.remove("show");
}

function updateLastUpdated() {
  const now = new Date();
  document.getElementById("current-date").textContent = now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  document.getElementById("last-update").textContent = "Last updated: just now";
  setInterval(() => {
    document.getElementById("last-update").textContent = "Last updated: " + Math.floor(Math.random() * 5) + " seconds ago";
  }, 5000);
}

function startLiveSimulation() {
  // Every 40 seconds, add a new random escalation
  setInterval(() => {
    if (Math.random() < 0.6 && allData.length < 1050) {
      const newId = "PLM-" + String(allData.length + 1).padStart(4, "0");
      const newItem = generateRows(allData.length + 1, allData.length + 1)[0];
      allData.push(newItem);

      if (currentTab === "client-escalations") {
        showNotification(`New escalation from ${newItem.sender_company}`, newItem.priority);
        renderDashboard();
      }
    }
  }, 40000);

  // Every 60 seconds, recalculate priorities and update
  setInterval(() => {
    renderDashboard();
  }, 60000);
}
