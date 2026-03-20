// Owner Assignment Logic — Rule-based with AI suggestions

function assignOwner(escalation, employees) {
  const { escalation_type, priority, account_size, sender_company, type } = escalation;

  // Filter available employees
  const available = employees.filter(e => e.current_status !== "On Leave");

  // Rule 1: Check if there's a primary AM for this account
  const primaryAM = available.find(e =>
    e.accounts_owned.some(acc => acc.toLowerCase().includes(sender_company.toLowerCase()))
  );
  if (primaryAM) {
    // Check capacity
    if (priority === "P1-Critical" && primaryAM.can_handle_p1 && primaryAM.current_p1_count < primaryAM.max_p1_load) {
      return { owner: primaryAM.name, employee_id: primaryAM.employee_id, reason: "Primary AM with capacity" };
    } else if (priority !== "P1-Critical") {
      return { owner: primaryAM.name, employee_id: primaryAM.employee_id, reason: "Primary AM" };
    }
  }

  // Rule 2: Legal escalations need legal specialist
  if (escalation_type === "legal") {
    const legalSpecialist = available.find(e =>
      e.can_handle_legal &&
      e.current_p1_count < e.max_p1_load
    );
    if (legalSpecialist) {
      return { owner: legalSpecialist.name, employee_id: legalSpecialist.employee_id, reason: "Legal specialist" };
    }
  }

  // Rule 3: Churn escalations need churn specialist
  if (escalation_type === "churn") {
    const churnSpecialist = available.find(e =>
      e.can_handle_churn &&
      e.current_p1_count < e.max_p1_load
    );
    if (churnSpecialist) {
      return { owner: churnSpecialist.name, employee_id: churnSpecialist.employee_id, reason: "Churn specialist" };
    }
  }

  // Rule 4: P1 needs Senior AM
  if (priority === "P1-Critical") {
    const seniorAMs = available.filter(e =>
      e.can_handle_p1 &&
      e.current_p1_count < e.max_p1_load
    ).sort((a, b) => {
      // Sort by: fewest P1s first, then best SLA rate
      const loadScore = (a.current_p1_count / a.max_p1_load) - (b.current_p1_count / b.max_p1_load);
      if (loadScore !== 0) return loadScore;
      return b.sla_adherence_rate_pct - a.sla_adherence_rate_pct;
    });
    if (seniorAMs.length > 0) {
      return { owner: seniorAMs[0].name, employee_id: seniorAMs[0].employee_id, reason: "Best available Senior AM" };
    }
  }

  // Rule 5: Domain match
  if (escalation_type) {
    const domainMatch = available.filter(e =>
      (e.primary_domain === escalation_type || e.secondary_domain === escalation_type) &&
      e.current_p2_count < e.max_p2_load
    ).sort((a, b) => {
      return (a.current_p1_count + a.current_p2_count) - (b.current_p1_count + b.current_p2_count);
    });
    if (domainMatch.length > 0) {
      return { owner: domainMatch[0].name, employee_id: domainMatch[0].employee_id, reason: "Domain specialist" };
    }
  }

  // Rule 6: Lowest workload with good SLA
  const byWorkload = available.filter(e => e.role !== "VP").sort((a, b) => {
    const aLoad = a.current_p1_count * 3 + a.current_p2_count * 2 + a.current_p3_count;
    const bLoad = b.current_p1_count * 3 + b.current_p2_count * 2 + b.current_p3_count;
    return aLoad - bLoad;
  });
  if (byWorkload.length > 0) {
    return { owner: byWorkload[0].name, employee_id: byWorkload[0].employee_id, reason: "Lowest workload" };
  }

  // Rule 7: Fallback — Team Lead
  const teamLead = employees.find(e => e.employee_id === "AM-018");
  return { owner: teamLead.name, employee_id: teamLead.employee_id, reason: "Fallback: Team Lead" };
}

function getOwnerSuggestions(escalation, employees) {
  const suggestions = [];
  const { escalation_type, priority, sender_company } = escalation;

  employees.forEach(emp => {
    if (emp.current_status === "On Leave") return;

    let score = 0;
    let reasons = [];

    // Primary account
    if (emp.accounts_owned.some(acc => acc.toLowerCase().includes((sender_company || "").toLowerCase()))) {
      score += 40;
      reasons.push("Primary AM");
    }

    // P1 capability
    if (priority === "P1-Critical" && emp.can_handle_p1) {
      score += 20;
      reasons.push("P1 certified");
    }

    // Domain match
    if (emp.primary_domain === escalation_type) { score += 15; reasons.push("Domain expert"); }
    else if (emp.secondary_domain === escalation_type) { score += 8; reasons.push("Secondary domain"); }

    // Legal/churn specialist
    if (escalation_type === "legal" && emp.can_handle_legal) { score += 15; reasons.push("Legal specialist"); }
    if (escalation_type === "churn" && emp.can_handle_churn) { score += 15; reasons.push("Churn specialist"); }

    // Availability/capacity penalty
    const loadRatio = priority === "P1-Critical"
      ? emp.current_p1_count / emp.max_p1_load
      : emp.current_p2_count / emp.max_p2_load;
    score -= loadRatio * 20;

    // SLA adherence bonus
    score += (emp.sla_adherence_rate_pct / 100) * 10;

    if (score > 0) {
      suggestions.push({
        employee: emp,
        score: Math.round(score),
        reasons,
        currentLoad: emp.current_p1_count + emp.current_p2_count + emp.current_p3_count
      });
    }
  });

  return suggestions.sort((a, b) => b.score - a.score).slice(0, 5);
}

function calculatePriorityScore(escalation) {
  const text = ((escalation.mail_body || "") + " " + (escalation.subject || "")).toLowerCase();
  let score = 0;

  // Urgency language (0-25 pts)
  const highUrgency = ["irdai", "legal action", "last warning", "going public", "linkedin", "social media", "court", "investors", "twitter", "consumer forum"];
  const medUrgency = ["urgent", "immediately", "critical", "emergency", "asap", "right now", "frustration", "unacceptable"];

  if (highUrgency.some(k => text.includes(k))) score += 25;
  else if (medUrgency.some(k => text.includes(k))) score += 15;
  else score += 5;

  // Account size (0-25 pts)
  const accountScore = { "Enterprise": 25, "Mid-Market": 15, "SMB": 8, "Individual": 3 };
  score += accountScore[escalation.account_size] || 5;

  // Time unread — dynamic (0-25 pts)
  const hrs = escalation._hoursUnread || 0;
  if (hrs > 72) score += 25;
  else if (hrs > 48) score += 20;
  else if (hrs > 24) score += 15;
  else if (hrs > 8) score += 10;
  else if (hrs > 2) score += 5;

  // Escalation type severity (0-15 pts)
  const typeScore = {
    legal: 15, churn: 13, claim: 12, policy: 10,
    onboarding: 8, billing: 7, platform: 6, service: 5, training: 2
  };
  score += typeScore[escalation.escalation_type] || 0;

  // Repeat escalation bonus (0-10 pts)
  if ((escalation._previousEscalations || 0) > 2) score += 10;
  else if ((escalation._previousEscalations || 0) > 0) score += 5;

  return {
    score,
    priority: score >= 70 ? "P1-Critical" : score >= 50 ? "P2-High" : score >= 30 ? "P3-Medium" : "P4-Low"
  };
}

// Detect employee escalation type from message
function detectEmployeeEscalationType(message) {
  const text = (message || "").toLowerCase();
  const signals = {
    "awaiting_decision": ["need your approval", "awaiting your call", "need avik to decide", "business exception", "for your eyes", "fyi avik"],
    "blocker": ["stuck", "cannot proceed", "blocked", "waiting on you", "need unblocking", "escalating to you"],
    "handoff": ["on vacation", "on leave", "ooo", "going on leave", "transferring to avik", "please take over"],
    "capacity_alert": ["at capacity", "overloaded", "open p1s", "need support", "who should take", "additional resource"],
    "system_issue": ["portal is down", "tpa integration broken", "system failure", "clients affected", "cashless approvals failing"],
    "sensitive_client": ["might go as social escalation", "sensitive customer", "threatening irdai", "legal action possible", "reputation risk"]
  };

  for (const [type, keywords] of Object.entries(signals)) {
    if (keywords.some(k => text.includes(k))) return type;
  }
  return "general";
}
