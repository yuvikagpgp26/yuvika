// Data Generator — Creates 1000 rows of dummy data programmatically

function generateAllData() {
  const seedData = SEED_DATA; // PLM-0001 to PLM-0020
  const generatedData = generateRows(0021, 1020);
  return [...seedData, ...generatedData];
}

function generateRows(startId, endId) {
  const rows = [];
  const companies = ["Razorpay", "Swiggy", "Zomato", "Zepto", "CRED", "Nykaa", "Paytm", "Meesho",
    "Urban Company", "Cars24", "Groww", "Freshworks", "InMobi", "BlackBuck", "Dunzo", "Bounce",
    "Bigbasket", "HealthifyMe", "Moglix", "Lenskart", "Ola", "PhonePe", "Darwinbox", "Cleartax",
    "Springworks", "Slice", "OneCard", "Jar", "Keka", "BrowserStack", "FinStack", "RetailEdge",
    "Klub", "CloudNine", "SafeGuard", "MediaPlex", "LogiCorp", "EduNation", "BuildRight",
    "GreenEnergy", "DataBridge", "CreativeMinds", "NovaMed", "TechStudio India"];

  const roles = ["HR Head", "CEO", "CHRO", "CFO", "HR Director", "HR Manager", "HR Business Partner",
    "Founder", "Accounts Team", "Operations Head", "VP HR", "People Head", "COO"];

  const internalTeamNames = ["Arun Saseedharan", "Vaishnavi Bhat", "Ipsita Sahu", "Mikhel Dhiman",
    "Subash P", "Rajorshi Chowdhury", "Susmita D", "Manashi B", "Rather Faisal", "Arjun Das",
    "Tanya Singh", "Arun Chacko"];

  const types = {
    escalation: 90,
    routine: 510,
    feedback_positive: 99,
    new_enquiry: 85,
    referral: 62,
    renewal: 46,
    internal_team: 44,
    proposal: 44
  };

  const escalationSubtypes = {
    claim: 33,
    legal: 13,
    onboarding: 13,
    platform: 9,
    billing: 8,
    churn: 6,
    policy: 4,
    service: 4
  };

  const months = ["10-2025", "11-2025", "12-2025", "01-2026", "02-2026", "03-2026"];
  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const sources = ["Email", "Slack", "WhatsApp"];
  const statuses = ["New", "Unread", "In Review", "In Progress", "Blocked", "Resolved"];
  const owners = ["Arun Saseedharan", "Vaishnavi Bhat", "Ipsita Sahu", "Mikhel Dhiman", "Subash P",
    "Rajorshi Chowdhury", "Susmita D", "Manashi B", "Rather Faisal", "Vidushi M", "Arun Chacko",
    "Abhishek Ranjan", "Priya Nair", "Rohan Kapoor", "Sneha Patel", "Kavya Sharma", "Arjun Das",
    "Tanya Singh", "Gaurav Agarwal", "Unassigned"];

  const accountSizes = ["Enterprise", "Mid-Market", "SMB", "Individual"];

  const escalationSubjects = {
    claim: ["Claim Reimbursement Pending", "Insurance Claim Delay", "Critical Claim Issue", "Claim Payment Due"],
    legal: ["Legal Notice Required", "Compliance Concern", "IRDAI Escalation Risk", "Legal Team Involvement"],
    onboarding: ["Employee Data Error", "Policy Coverage Issue", "Dependent Not Added", "Enrollment Problem"],
    billing: ["Incorrect Billing Amount", "Premium Overcharge", "Invoice Discrepancy", "Billing Correction Needed"],
    churn: ["Partnership Concerns", "Service Quality Issue", "Renewal Discussion Required", "Account at Risk"],
    platform: ["Platform Technical Issue", "Portal Access Problem", "System Error", "App Functionality Issue"],
    policy: ["Policy Document Required", "Health ID Issue", "Coverage Question", "Policy Terms Clarification"],
    service: ["Service Quality Complaint", "Support Response Issue", "Team Responsiveness Concern", "Service Escalation"]
  };

  const escalationBodies = {
    claim: ["We have a pending claim that needs urgent attention. Our employee is waiting for reimbursement.",
      "The claim filed on {{date}} still hasn't been processed. We need immediate update.",
      "Multiple claims are pending and our team is frustrated with the delays."],
    legal: ["We are considering legal action due to service failures.",
      "This issue may require involvement of our legal team.",
      "We are exploring regulatory escalation if not resolved."],
    onboarding: ["We discovered data errors in our policy coverage.",
      "Our employees are not showing up in the system correctly.",
      "Coverage discrepancies have been identified that need correction."],
    billing: ["Our premium has been overcharged without explanation.",
      "Billing discrepancy of significant amount identified.",
      "We've raised this multiple times with no resolution."],
    churn: ["Service quality has deteriorated significantly.",
      "We're reconsidering our partnership with your company.",
      "Unless improvements are made, we will switch providers."],
    platform: ["The Plum portal is experiencing technical issues.",
      "Our employees cannot access the platform properly.",
      "System outage is affecting our operations."],
    policy: ["Policy documents need to be updated and shared.",
      "Health IDs have not been issued to our employees.",
      "Coverage details need clarification."],
    service: ["Support response time has been poor.",
      "Our account needs better service attention.",
      "We're not receiving the level of service expected."]
  };

  const asks = {
    escalation: ["Immediate escalation to senior team required", "Urgent intervention needed",
      "This requires VP-level attention", "Critical issue needs resolution today"],
    routine: ["Please process this request", "Standard follow-up action needed",
      "Schedule as per normal timeline", "Regular handling sufficient"],
    feedback_positive: ["No action needed - acknowledgment appreciated",
      "Thank you for the update", "Sharing positive feedback"],
    new_enquiry: ["Qualify and follow up with prospect",
      "Send proposal and schedule meeting", "New business opportunity"],
    referral: ["Contact referred person for new business",
      "Follow up on introduction", "Nurture referral lead"],
    renewal: ["Schedule renewal discussion call", "Prepare renewal proposal",
      "Coordinate renewal process"],
    proposal: ["Review and send proposal", "Schedule client meeting",
      "Discuss proposal terms"]
  };

  let typeCounter = { ...types };
  let subtypeCounter = { ...escalationSubtypes };
  let priorityCounter = { p1: 47, p2: 62, p3: 341, p4: 550 };
  let sourceCounter = { Email: 427, Slack: 91, WhatsApp: 82 }; // 427+91+82 = 600 remaining + 20 from seed

  for (let i = startId; i <= endId; i++) {
    const type = selectFromDistribution(typeCounter);
    const source = selectFromDistribution(sourceCounter);
    const priority = selectFromDistribution(priorityCounter);

    const slaMap = { "P1-Critical": 2, "P2-High": 24, "P3-Medium": 48, "P4-Low": 72 };
    const month = months[Math.floor(Math.random() * months.length)];
    const [dayStr, monthYear] = month.split("-");
    const date = Math.floor(Math.random() * 28) + 1;
    const dateStr = `${String(date).padStart(2, "0")}-${dayStr}-20${monthYear}`;
    const dayOfWeek = daysOfWeek[Math.floor(Math.random() * 7)];
    const hour = Math.floor(Math.random() * 24);
    const min = Math.floor(Math.random() * 60);
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    const time = `${String(displayHour).padStart(2, "0")}:${String(min).padStart(2, "0")} ${period}`;

    const company = companies[Math.floor(Math.random() * companies.length)];
    const accountSize = selectWeighted(accountSizes, [0.3, 0.4, 0.25, 0.05]);

    let sender_name, sender_email, sender_role;
    if (type === "internal_team") {
      sender_name = internalTeamNames[Math.floor(Math.random() * internalTeamNames.length)];
      sender_email = sender_name.toLowerCase().replace(/\s+/g, ".") + "@plumhq.com";
      sender_role = "Account Manager";
    } else {
      sender_name = ["Rajesh", "Priya", "Amit", "Deepa", "Vikram", "Anita", "Nikhil", "Kavya",
        "Rohan", "Simran", "Arjun", "Neha", "Gaurav", "Divya", "Sanjay"][Math.floor(Math.random() * 15)] +
        " " + ["Singh", "Patel", "Gupta", "Sharma", "Kumar", "Verma", "Nair", "Bhat"][Math.floor(Math.random() * 8)];
      sender_email = sender_name.toLowerCase().replace(/\s+/g, ".") + "@" + company.toLowerCase().replace(/\s+/g, "") + ".com";
      sender_role = roles[Math.floor(Math.random() * roles.length)];
    }

    let escalation_type = "";
    let subject = "";
    let mail_body = "";
    let ask = asks[type][Math.floor(Math.random() * asks[type].length)];

    if (type === "escalation") {
      escalation_type = selectFromDistribution(subtypeCounter);
      subject = escalationSubjects[escalation_type][Math.floor(Math.random() * escalationSubjects[escalation_type].length)];
      mail_body = escalationBodies[escalation_type][Math.floor(Math.random() * escalationBodies[escalation_type].length)];
      if (escalation_type === "claim") ask = "Resolve pending claim urgently";
      else if (escalation_type === "legal") ask = "Legal team review required";
      else if (escalation_type === "churn") ask = "Prevent account churn at renewal";
      else if (escalation_type === "billing") ask = "Correct billing error immediately";
    } else if (type === "feedback_positive") {
      subject = "Positive Feedback - Great Work";
      mail_body = "Your team has been doing an excellent job. We appreciate the support.";
    } else if (type === "new_enquiry") {
      subject = "Interested in Plum Services";
      mail_body = `We are a growing company looking for employee health insurance. Would like to learn more about your offerings.`;
    } else if (type === "referral") {
      subject = "Referral - Friend Looking for Insurance";
      mail_body = "I'm referring a colleague who needs group health insurance. Could you reach out?";
    } else if (type === "renewal") {
      subject = "Policy Renewal Discussion";
      mail_body = "Our policy is coming up for renewal. Let's discuss the terms for the next period.";
    } else if (type === "proposal") {
      subject = "Insurance Proposal Request";
      mail_body = "Can you send us a proposal for our organization's group health insurance needs?";
    } else {
      subject = ["Policy Question", "Billing Inquiry", "Claim Status Update", "Benefits Question", "New Joiners"][Math.floor(Math.random() * 5)];
      mail_body = "Hi Team, I have a quick question about our policy. Could you please assist?";
    }

    const status = selectWeighted(statuses, [0.4, 0.3, 0.15, 0.1, 0.04, 0.01]);
    const owner = status === "Resolved" ? owners[Math.floor(Math.random() * (owners.length - 1))] :
                  Math.random() < 0.4 ? "Unassigned" : owners[Math.floor(Math.random() * (owners.length - 1))];

    rows.push({
      email_id: `PLM-${String(i).padStart(4, "0")}`,
      date: dateStr,
      day: dayOfWeek,
      time: time,
      source: source,
      sender_name: sender_name,
      sender_email: sender_email,
      sender_company: company,
      sender_role: sender_role,
      subject: subject,
      mail_body: mail_body + ` (from ${company})`,
      ask: ask,
      type: type,
      escalation_type: escalation_type,
      priority: priority,
      status: status,
      owner: owner,
      sla_hours: slaMap[priority],
      account_size: accountSize
    });
  }

  return rows;
}

function selectFromDistribution(counter) {
  const entries = Object.entries(counter).filter(([_, count]) => count > 0);
  if (entries.length === 0) return Object.keys(counter)[0];

  const total = entries.reduce((sum, [_, count]) => sum + count, 0);
  let rand = Math.random() * total;

  for (const [key, count] of entries) {
    rand -= count;
    if (rand <= 0) {
      counter[key]--;
      return key;
    }
  }

  const last = entries[entries.length - 1][0];
  counter[last]--;
  return last;
}

function selectWeighted(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let rand = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return items[i];
  }
  return items[items.length - 1];
}

// Global: Generate on load
let ALL_DATA = [];
function initializeData() {
  ALL_DATA = generateAllData();
  return ALL_DATA;
}
