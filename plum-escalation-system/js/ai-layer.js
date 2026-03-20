// AI Layer — Claude API Integration with fallback to pre-computed data

const AI_CONFIG = {
  model: "claude-sonnet-4-20250514",
  apiEndpoint: "https://api.anthropic.com/v1/messages",
  apiKey: window.ANTHROPIC_API_KEY || null,
  demoMode: true // Always demo mode until API key configured
};

// Pre-computed reply templates for escalation types
const REPLY_TEMPLATES = {
  claim: {
    subject: "Re: {{subject}} — Immediate Action Being Taken",
    body: `Dear {{sender_name}},

Thank you for reaching out. I sincerely apologize for the distress caused by the delay in processing claim {{claim_ref}}.

I have personally taken this matter up with our claims team and TPA. Here is what is happening right now:
1. I have escalated this to our Senior Claims Manager with a 4-hour resolution deadline
2. The TPA has been alerted and their escalation desk is now engaged
3. You will receive an update by {{deadline}}

I take full responsibility for ensuring this is resolved today.

Warm regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  },
  legal: {
    subject: "Re: {{subject}} — Senior Leadership Intervention",
    body: `Dear {{sender_name}},

I have personally reviewed your message and I understand the severity of the situation.

Please know that I take this matter extremely seriously. I am personally overseeing the resolution of this issue. Our legal and senior leadership team has been informed.

I would like to schedule an urgent call with you today to discuss the path forward and ensure this is resolved to your complete satisfaction.

Please share your availability for the next 2 hours and I will make myself available.

Regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  },
  churn: {
    subject: "Re: {{subject}} — Personal Commitment from Leadership",
    body: `Dear {{sender_name}},

Thank you for being direct with me — I genuinely appreciate it.

Your feedback reflects a failure on our part and I take full ownership. I understand your trust has been eroded and that is unacceptable.

I would like to personally speak with you this week to: (1) Understand your specific concerns in detail, (2) Present you with a concrete action plan, (3) Make a personal commitment to the improvement you deserve.

Before our renewal discussion in April, I want to demonstrate — not just promise — the change in service quality.

Can we speak tomorrow? I will make time at your convenience.

Regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  },
  billing: {
    subject: "Re: {{subject}} — Overcharge Being Reversed",
    body: `Dear {{sender_name}},

I have reviewed your message regarding the billing discrepancy.

I have immediately escalated this to our Finance team with instructions for same-day resolution. The overcharge of {{amount}} will be reversed within 24-48 hours and you will receive written confirmation.

I sincerely apologize that this was not resolved through your earlier communications — that is a process failure I am addressing internally.

You will receive a call from our Finance team by EOD today.

Regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  },
  onboarding: {
    subject: "Re: {{subject}} — Immediate Correction Being Made",
    body: `Dear {{sender_name}},

Thank you for flagging this serious discrepancy. I have reviewed your concern.

I have assigned our Senior Onboarding Specialist to audit and correct your employee data immediately. This will be completed within 24 hours. Any claims rejected due to this error on our part will be processed as exceptions.

I apologize for the inconvenience and the compliance risk this has created.

Regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  },
  platform: {
    subject: "Re: {{subject}} — Tech Team On It",
    body: `Dear {{sender_name}},

I have escalated your portal issue to our Technology team with P1 priority.

While they work on the fix (expected within 4 hours), here is an immediate workaround: Please email your documents directly to claims@plumhq.com with your policy number in the subject line. Our team will manually process the submission.

I will personally follow up once the portal issue is resolved.

Regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  },
  policy: {
    subject: "Re: {{subject}} — Immediate Action",
    body: `Dear {{sender_name}},

I sincerely apologize for this oversight. Health IDs should have been issued within 2 weeks of policy activation — this has not happened and I take full responsibility.

I have raised an emergency ticket with our Policy Operations team. All {{count}} Health IDs will be issued within 48 hours. For any employee who faces a cashless issue in the interim, please have them call our emergency line: 1800-XXX-XXXX and mention "POLICY-EMERGENCY".

Regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  },
  service: {
    subject: "Re: {{subject}} — Service Recovery Plan",
    body: `Dear {{sender_name}},

Thank you for bringing this to my attention. I am sorry for the poor experience your team has had.

I am personally reviewing your account and will ensure the service delivery improves immediately. I have assigned a dedicated Senior AM to your account who will reach out within 4 hours.

Regards,
Avik Bhandari
VP, Account Management | Plum Insurance`
  }
};

// Get AI-generated or pre-computed summary
function getEscalationSummary(item) {
  // Use pre-computed data in demo mode
  const type = item.escalation_type || "general";
  const urgencyWords = detectUrgencySignals(item.mail_body || "");

  return {
    summary: generateSummary(item),
    ask: item.ask || "Review and take appropriate action",
    escalation_type: item.escalation_type || "",
    urgency_signals: urgencyWords,
    sentiment: detectSentiment(item.mail_body || "", item.priority),
    account_size: item.account_size || "Mid-Market"
  };
}

function generateSummary(item) {
  if (item.type !== "escalation") return item.ask || "";

  const company = item.sender_company || "Client";
  const type = item.escalation_type || "general";
  const name = item.sender_name || "Client";
  const role = item.sender_role || "";

  const summaryTemplates = {
    claim: `${role} at ${company} escalating pending/rejected insurance claim. Employee affected and family under financial stress. Immediate claims team intervention required.`,
    legal: `${company} formally threatening IRDAI complaint and/or legal action. Senior leadership and legal team visibility required immediately.`,
    churn: `${company} explicitly considering switching to a competitor. Account at risk with renewal upcoming. CEO/senior intervention needed to retain.`,
    billing: `${company} reporting incorrect billing/overcharge. Finance team dispute with client threatening payment reversal. Immediate correction required.`,
    onboarding: `${company} facing employee data errors — wrong coverage or missing members. Compliance risk. Immediate audit and correction needed.`,
    platform: `${company} reporting technical issues with Plum portal. Employees unable to access services. Tech escalation + workaround needed.`,
    policy: `${company} facing policy document/Health ID issues. Employees denied cashless treatment. Operations team escalation required.`,
    service: `${company} reporting service quality deterioration and unresponsive support. Account satisfaction at risk.`
  };

  return summaryTemplates[type] || `${company} has raised an escalation requiring immediate attention from ${role || "senior leadership"}.`;
}

function detectUrgencySignals(text) {
  const signals = [];
  const keywords = {
    "IRDAI": /irdai/i,
    "Legal Action": /legal action|file.{0,10}complaint|consult.{0,10}lawyer/i,
    "Social Media": /linkedin|twitter|social media|going public|post.{0,10}thread/i,
    "Medical Emergency": /emergency|hospital|admitted|cardiac|surgery/i,
    "Churn Risk": /moving to competitor|switching|acko|nova|other provider/i,
    "Last Warning": /last.{0,10}warning|final.{0,10}email|24 hours|ultimatum/i,
    "Financial Impact": /rs\s*\d|lakh|crore|overcharge|refund/i,
    "Repeat Escalation": /\d+.{0,10}emails|called.{0,10}times|multiple requests/i
  };

  for (const [label, pattern] of Object.entries(keywords)) {
    if (pattern.test(text)) signals.push(label);
  }
  return signals;
}

function detectSentiment(text, priority) {
  if (priority === "P1-Critical") {
    const critical = /formal complaint|legal|irdai|last warning|going public|unacceptable|failure/i;
    if (critical.test(text)) return "Critical";
    return "Angry";
  }
  if (priority === "P2-High") {
    const frustrated = /frustrated|extreme|no response|ignored|\d+ times/i;
    if (frustrated.test(text)) return "Frustrated";
    return "Concerned";
  }
  return "Neutral";
}

function getReplyTemplate(item) {
  const type = item.escalation_type || "claim";
  const template = REPLY_TEMPLATES[type] || REPLY_TEMPLATES.claim;

  return {
    subject: template.subject
      .replace("{{subject}}", item.subject || "Your Escalation")
      .replace("{{sender_name}}", item.sender_name || ""),
    body: template.body
      .replace(/\{\{sender_name\}\}/g, item.sender_name || "")
      .replace("{{claim_ref}}", "the referenced claim")
      .replace("{{deadline}}", "3:00 PM today")
      .replace("{{amount}}", "the overcharged amount")
      .replace("{{count}}", "all")
  };
}

// Simulated AI call — returns pre-computed data or falls back to rule-based
async function classifyEscalation(messageText, existingData = {}) {
  if (!AI_CONFIG.apiKey || AI_CONFIG.demoMode) {
    // Demo mode: use pre-computed fields
    return getEscalationSummary(existingData);
  }

  try {
    const response = await fetch(AI_CONFIG.apiEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": AI_CONFIG.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: AI_CONFIG.model,
        max_tokens: 500,
        messages: [{
          role: "user",
          content: `You are an escalation classifier for Plum Insurance. Analyze this message and return ONLY a JSON object:

Message: "${messageText.slice(0, 1000)}"

Return JSON with these exact keys:
{
  "summary": "2-3 line summary of the issue",
  "ask": "exact action needed in 1 line",
  "escalation_type": "claim|onboarding|billing|platform|service|policy|churn|legal",
  "urgency_signals": ["array", "of", "signals"],
  "sentiment": "Critical|Angry|Frustrated|Concerned|Neutral",
  "account_size": "Enterprise|Mid-Market|SMB|Individual"
}`
        }]
      })
    });

    const data = await response.json();
    const content = data.content[0].text;
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.warn("AI classification failed, using fallback:", e.message);
  }

  return getEscalationSummary(existingData);
}

async function checkIsEscalation(messageText) {
  if (!AI_CONFIG.apiKey || AI_CONFIG.demoMode) {
    // Simple rule-based detection for demo mode
    const escalationKeywords = /irdai|legal|complaint|urgent|emergency|threatening|overcharge|not covered|unacceptable|frustrated|delay|last warning|going public/i;
    return escalationKeywords.test(messageText);
  }

  try {
    const response = await fetch(AI_CONFIG.apiEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": AI_CONFIG.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: AI_CONFIG.model,
        max_tokens: 10,
        messages: [{
          role: "user",
          content: `You are an escalation detector for Plum Insurance. Message: "${messageText.slice(0, 500)}" Is this an escalation requiring senior leadership action? Reply ONLY: YES or NO`
        }]
      })
    });
    const data = await response.json();
    return data.content[0].text.trim().toUpperCase() === "YES";
  } catch (e) {
    return false;
  }
}
