const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const STORAGE_KEYS = {
  auth: 'klyro_portal_auth',
  clients: 'klyro_clients_v1',
  invoices: 'klyro_invoices_v1',
  tickets: 'klyro_tickets_v1'
};

const STAGES = ['Planning', 'Development', 'Testing', 'Completed'];

const DEFAULT_PROJECTS = [
  {
    id: 'PRJ-401',
    name: 'Meridian Wealth Client App',
    lead: 'Engineering Pod Alpha',
    stageIndex: 1,
    progress: 62,
    eta: 'Target launch: May 18',
    summary: 'Custom web portal with role-based auth, portfolio analytics, and advance billing integration.'
  },
  {
    id: 'PRJ-389',
    name: 'Core Cloud Data Migration',
    lead: 'Cloud & SRE Team',
    stageIndex: 2,
    progress: 84,
    eta: 'UAT sign-off: Apr 29',
    summary: 'Zero-downtime AWS containerization, automated CI/CD pipelines, and load testing.'
  },
  {
    id: 'PRJ-352',
    name: 'AI Support Automation',
    lead: 'Data & AI Lab',
    stageIndex: 3,
    progress: 100,
    eta: 'Delivered on schedule',
    summary: 'Retrieval-augmented service assistant and automated ticket triage deployed to production.'
  }
];

const DEFAULT_INVOICES = [
  {
    id: 'INV-1048',
    desc: 'Meridian Wealth App — Development Milestone #2',
    type: 'Invoice',
    due: '2026-12-20',
    amount: 9500,
    status: 'Pending',
    txn: ''
  },
  {
    id: 'ADV-1052',
    desc: 'Phase 3 Security Audit & Testing Retainer',
    type: 'Advance Payment',
    due: '2026-12-28',
    amount: 4800,
    status: 'Pending',
    txn: ''
  },
  {
    id: 'INV-1035',
    desc: 'Discovery, UX Blueprint & Architecture Advance',
    type: 'Advance Payment',
    due: '2026-11-10',
    amount: 7200,
    status: 'Paid',
    txn: 'TXN-KLY-71904'
  }
];

const DEFAULT_TICKETS = [
  {
    id: 'TKT-2041',
    project: 'Core Cloud Data Migration',
    subject: 'Staging webhook latency spike during batch sync',
    desc: 'Observed ~4.2s response time on nightly ERP webhook ingestion.',
    priority: 'High',
    status: 'In Progress',
    created: '2026-12-10'
  },
  {
    id: 'TKT-2034',
    project: 'AI Support Automation',
    subject: 'Add SSO role mapping for regional support leads',
    desc: 'Completed SAML attribute mapping and verified in production.',
    priority: 'Low',
    status: 'Resolved',
    created: '2026-12-03'
  }
];

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : structuredClone(fallback);
  } catch {
    return structuredClone(fallback);
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function formatUSD(n) {
  return '$' + Number(n).toLocaleString('en-US');
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

/* ---------------- NAVIGATION & CONTACT ---------------- */
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

document.getElementById('year').textContent = new Date().getFullYear();

const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = f.get('name').trim();
    const email = f.get('email').trim();
    const phone = (f.get('phone') || '').trim();
    const service = f.get('service');
    const message = f.get('message').trim();
    const submittedAt = new Date().toLocaleString();
    const businessEmail = 'klllyyro@gmail.com';
    const noteEl = document.getElementById('formNote');
    const submitBtn = form.querySelector('button[type="submit"]');

    const subject = encodeURIComponent(`Klyro Enquiry — ${service}`);
    const body = encodeURIComponent(
      `New Klyro Client Enquiry\n` +
      `-------------------------\n` +
      `Client Name: ${name}\n` +
      `Client Email: ${email}\n` +
      `Mobile Number: ${phone || 'Not provided'}\n` +
      `Area of Interest: ${service}\n` +
      `Project Challenge:\n${message || 'Not provided'}\n\n` +
      `Submitted: ${submittedAt}\n`
    );
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${businessEmail}&su=${subject}&body=${body}`;

    if (submitBtn) submitBtn.disabled = true;
    noteEl.textContent = `Sending enquiry directly to ${businessEmail}…`;

    try {
      const res = await fetch(`https://formsubmit.co/ajax/${businessEmail}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          'Client Name': name,
          'Client Email': email,
          'Mobile Number': phone || 'Not provided',
          'Area of Interest': service,
          'Project Challenge': message || 'Not provided',
          'Submitted At': submittedAt,
          _replyto: email,
          _subject: `Klyro Enquiry — ${service}`,
          _captcha: 'false',
          _template: 'table'
        })
      });
      const data = await res.json().catch(() => ({}));
      form.reset();
      if (!res.ok || data.success === 'false' || data.success === false) {
        const needsActivation = /activat/i.test(data.message || '');
        const statusMsg = needsActivation
          ? `One-time activation link sent to ${businessEmail}. Click "Activate Form" in your Gmail inbox, or`
          : 'Mail relay unavailable right now.';
        noteEl.innerHTML = `${escapeHTML(statusMsg)} <a href="${gmailUrl}" target="_blank" rel="noopener" style="color:var(--gold-bright);text-decoration:underline;">Send via Gmail Web ↗</a>`;
        return;
      }
      noteEl.innerHTML = `<span style="color:var(--ok-ink);">Enquiry sent cleanly to ${businessEmail}. Thank you, ${escapeHTML(name)}!</span>`;
    } catch {
      form.reset();
      noteEl.innerHTML = `Could not reach mail relay. <a href="${gmailUrl}" target="_blank" rel="noopener" style="color:var(--gold-bright);text-decoration:underline;">Send via Gmail Web ↗</a>`;
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* ---------------- 1. CLIENT PORTAL, TRACKING, PAYMENTS & TICKETS ---------------- */
let invoices = loadJSON(STORAGE_KEYS.invoices, DEFAULT_INVOICES);
let tickets = loadJSON(STORAGE_KEYS.tickets, DEFAULT_TICKETS);
let activeInvoiceId = null;

const portalLoginWrap = document.getElementById('portalLoginWrap');
const portalDashboard = document.getElementById('portalDashboard');
const portalLoginError = document.getElementById('portalLoginError');

function isPortalSignedIn() {
  return localStorage.getItem(STORAGE_KEYS.auth) === 'true';
}

function setPortalSignedIn(signedIn, email = 'alex@meridianfin.com') {
  try {
    if (signedIn) {
      localStorage.setItem(STORAGE_KEYS.auth, 'true');
      localStorage.setItem('klyro_portal_email', email);
    } else {
      localStorage.removeItem(STORAGE_KEYS.auth);
    }
  } catch {
    // Ignore storage errors
  }
  renderPortalState();
}

function activatePortalTab(tabName) {
  document.querySelectorAll('.portal-tab').forEach(btn => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.portal-panel').forEach(panel => {
    const match = panel.id === `tab-${tabName}`;
    panel.hidden = !match;
    panel.classList.toggle('active', match);
  });
}

function renderProjects() {
  const inDev = DEFAULT_PROJECTS.filter(p => p.stageIndex === 1).length;
  const inTest = DEFAULT_PROJECTS.filter(p => p.stageIndex === 2).length;
  const completed = DEFAULT_PROJECTS.filter(p => p.stageIndex === 3).length;

  document.getElementById('trackingSummary').innerHTML = `
    <div class="summary-metric"><span>Active Portfolio</span><strong>${DEFAULT_PROJECTS.length}</strong></div>
    <div class="summary-metric"><span>Development</span><strong>${inDev}</strong></div>
    <div class="summary-metric"><span>Testing</span><strong>${inTest}</strong></div>
    <div class="summary-metric"><span>Completed</span><strong>${completed}</strong></div>
  `;

  document.getElementById('projectList').innerHTML = DEFAULT_PROJECTS.map(p => {
    const stagesHTML = STAGES.map((stage, idx) => {
      let cls = 'stage-step';
      let label = 'Upcoming';
      if (idx < p.stageIndex || (p.stageIndex === 3 && idx === 3)) {
        cls += ' done';
        label = 'Completed';
      } else if (idx === p.stageIndex) {
        cls += ' current';
        label = 'In Progress';
      }
      return `<div class="${cls}"><small>${label}</small><strong>${stage}</strong></div>`;
    }).join('');

    return `
      <article class="project-card">
        <div class="project-card-top">
          <div>
            <h4>${escapeHTML(p.name)}</h4>
            <p>${escapeHTML(p.summary)}</p>
          </div>
          <span class="project-progress-label">${p.progress}% · ${STAGES[p.stageIndex]}</span>
        </div>
        <div class="stage-pipeline">${stagesHTML}</div>
        <div class="project-foot">
          <span>Project ID: ${p.id} · ${escapeHTML(p.lead)}</span>
          <span>${escapeHTML(p.eta)}</span>
        </div>
      </article>
    `;
  }).join('');
}

function renderInvoices() {
  const paidTotal = invoices.filter(i => i.status === 'Paid').reduce((s, i) => s + i.amount, 0);
  const dueTotal = invoices.filter(i => i.status !== 'Paid').reduce((s, i) => s + i.amount, 0);
  const pendingCount = invoices.filter(i => i.status !== 'Paid').length;

  document.getElementById('paymentSummary').innerHTML = `
    <div class="summary-metric"><span>Total Billed</span><strong>${formatUSD(paidTotal + dueTotal)}</strong></div>
    <div class="summary-metric"><span>Paid to Date</span><strong>${formatUSD(paidTotal)}</strong></div>
    <div class="summary-metric"><span>Outstanding</span><strong>${formatUSD(dueTotal)}</strong></div>
    <div class="summary-metric"><span>Open Invoices</span><strong>${pendingCount}</strong></div>
  `;

  document.getElementById('invoiceTableBody').innerHTML = invoices.map(inv => {
    const isPaid = inv.status === 'Paid';
    const badgeCls = isPaid ? 'badge-paid' : 'badge-pending';
    const actionHTML = isPaid
      ? `<span class="ticket-meta">Receipt: ${escapeHTML(inv.txn)}</span>`
      : `<button type="button" class="button button-gold glow-btn button-sm pay-invoice-btn" data-id="${inv.id}">Pay Now</button>`;
    return `
      <tr>
        <td><strong>${escapeHTML(inv.id)}</strong></td>
        <td>${escapeHTML(inv.desc)}</td>
        <td>${escapeHTML(inv.type)}</td>
        <td>${escapeHTML(inv.due)}</td>
        <td><strong>${formatUSD(inv.amount)}</strong></td>
        <td><span class="status-badge ${badgeCls}">${escapeHTML(inv.status)}</span></td>
        <td>${actionHTML}</td>
      </tr>
    `;
  }).join('');

  document.querySelectorAll('.pay-invoice-btn').forEach(btn => {
    btn.addEventListener('click', () => openPaymentModal(btn.dataset.id));
  });
}

function renderTickets() {
  document.getElementById('ticketCountBadge').textContent = `${tickets.length} ticket${tickets.length === 1 ? '' : 's'}`;
  document.getElementById('portalTicketList').innerHTML = tickets.map(t => {
    const statusCls = t.status === 'Resolved' ? 'badge-resolved' : t.status === 'In Progress' ? 'badge-in-progress' : 'badge-open';
    const prioCls = `badge-${t.priority.toLowerCase()}`;
    return `
      <article class="ticket-item">
        <div class="ticket-item-top">
          <strong>${escapeHTML(t.id)} · ${escapeHTML(t.subject)}</strong>
          <div>
            <span class="status-badge ${prioCls}">${escapeHTML(t.priority)}</span>
            <span class="status-badge ${statusCls}">${escapeHTML(t.status)}</span>
          </div>
        </div>
        <p>${escapeHTML(t.desc)}</p>
        <div class="ticket-meta">
          <span>System: ${escapeHTML(t.project)}</span>
          <span>Logged: ${escapeHTML(t.created)}</span>
        </div>
      </article>
    `;
  }).join('');
}

let clients = loadJSON(STORAGE_KEYS.clients, []);

function findClientByEmail(email) {
  const norm = String(email || '').trim().toLowerCase();
  return clients.find(c => c.email.toLowerCase() === norm) || null;
}

function renderPortalState() {
  const signedIn = isPortalSignedIn();
  if (!portalDashboard) {
    if (portalLoginWrap) portalLoginWrap.hidden = false;
    return;
  }
  if (portalLoginWrap) portalLoginWrap.hidden = signedIn;
  portalDashboard.hidden = !signedIn;
  if (signedIn) {
    const email = localStorage.getItem('klyro_portal_email') || '';
    const client = findClientByEmail(email);
    const namePart = email ? email.split('@')[0].replace(/[._-]/g, ' ') : '';
    const displayName = (client && client.name) || namePart.replace(/\b\w/g, c => c.toUpperCase()) || 'Klyro Client';
    const initials = displayName.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    document.getElementById('portalUserName').textContent = displayName;
    document.getElementById('portalUserCompany').textContent = client
      ? `${client.email} · ${client.phone} · Active Client`
      : `${email || 'Client Workspace'} · Active Client`;
    document.getElementById('portalAvatar').textContent = initials || 'KL';
    renderProjects();
    renderInvoices();
    renderTickets();
  }
}

function openPortalPage(tab) {
  const target = tab ? `portal.html?tab=${encodeURIComponent(tab)}` : 'portal.html';
  window.location.href = target;
}

const newClientForm = document.getElementById('newClientForm');
if (newClientForm) {
  newClientForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const statusEl = document.getElementById('regStatus');

    if (!name || !phone || !email.includes('@')) {
      statusEl.style.color = 'var(--danger-ink)';
      statusEl.textContent = 'Please fill in your full name, mobile number, and valid email.';
      return;
    }
    if (password.length < 4) {
      statusEl.style.color = 'var(--danger-ink)';
      statusEl.textContent = 'Password must be at least 4 characters.';
      return;
    }
    if (password !== confirmPassword) {
      statusEl.style.color = 'var(--danger-ink)';
      statusEl.textContent = 'Password and Confirm Password do not match.';
      return;
    }

    const normEmail = email.toLowerCase();
    const existingIdx = clients.findIndex(c => c.email.toLowerCase() === normEmail);
    const record = { name, phone, email: normEmail, password, updatedAt: new Date().toISOString() };
    if (existingIdx >= 0) {
      clients[existingIdx] = record;
    } else {
      clients.push(record);
    }
    saveJSON(STORAGE_KEYS.clients, clients);

    try {
      localStorage.setItem('klyro_last_registered_email', normEmail);
      localStorage.removeItem(STORAGE_KEYS.auth);
    } catch {
      // Ignore storage errors
    }

    statusEl.style.color = 'var(--ok-ink)';
    statusEl.textContent = `Account saved for ${name}! Opening Client Login…`;
    setTimeout(() => {
      window.location.href = 'portal.html?registered=1';
    }, 550);
  });
}

const portalLoginForm = document.getElementById('portalLoginForm');
if (portalLoginForm) {
  const params = new URLSearchParams(window.location.search);
  const lastEmail = localStorage.getItem('klyro_last_registered_email');
  if (params.get('registered') === '1' && lastEmail) {
    const emailInput = document.getElementById('portalEmail');
    if (emailInput) emailInput.value = lastEmail;
    if (portalLoginError) {
      portalLoginError.style.color = 'var(--ok-ink)';
      portalLoginError.textContent = 'Account saved! Enter your password to log in.';
    }
  }

  portalLoginForm.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('portalEmail').value.trim();
    const pass = document.getElementById('portalPassword').value;
    if (portalLoginError) portalLoginError.style.color = 'var(--danger-ink)';

    if (!email.includes('@') || pass.length < 4) {
      portalLoginError.textContent = 'Please enter a valid client email and password.';
      return;
    }

    const client = findClientByEmail(email);
    if (!client) {
      portalLoginError.textContent = 'Account not found. Click "New Client" below to register first.';
      return;
    }
    if (client.password !== pass) {
      portalLoginError.textContent = 'Incorrect password. Please try again.';
      return;
    }

    portalLoginError.textContent = '';
    setPortalSignedIn(true, client.email);
    if (!portalDashboard) openPortalPage();
  });
}

const portalLogoutBtn = document.getElementById('portalLogoutBtn');
if (portalLogoutBtn) {
  portalLogoutBtn.addEventListener('click', () => {
    setPortalSignedIn(false);
  });
}

document.querySelectorAll('.portal-tab').forEach(btn => {
  btn.addEventListener('click', () => activatePortalTab(btn.dataset.tab));
});

const initialTab = new URLSearchParams(window.location.search).get('tab');
if (portalDashboard && initialTab && ['tracking', 'payments', 'tickets'].includes(initialTab)) {
  activatePortalTab(initialTab);
}

/* Payment Checkout Modal */
const paymentModal = document.getElementById('paymentModal');
const paymentModalSummary = document.getElementById('paymentModalSummary');
const payCardFields = document.getElementById('payCardFields');

function openPaymentModal(invoiceId) {
  if (!paymentModal) return;
  const inv = invoices.find(i => i.id === invoiceId);
  if (!inv) return;
  activeInvoiceId = invoiceId;
  document.getElementById('paymentModalTitle').textContent = `Pay ${inv.id}`;
  paymentModalSummary.innerHTML = `
    <strong>${escapeHTML(inv.desc)}</strong><br>
    Type: ${escapeHTML(inv.type)} · Due ${escapeHTML(inv.due)}<br>
    Amount Due: <strong>${formatUSD(inv.amount)}</strong>
  `;
  document.getElementById('confirmPayBtn').innerHTML = `Pay ${formatUSD(inv.amount)} Now <span>↗</span>`;
  paymentModal.hidden = false;
}

function closePaymentModal() {
  if (!paymentModal) return;
  paymentModal.hidden = true;
  activeInvoiceId = null;
}

const closePaymentModalBtn = document.getElementById('closePaymentModal');
if (closePaymentModalBtn) closePaymentModalBtn.addEventListener('click', closePaymentModal);
if (paymentModal) {
  paymentModal.addEventListener('click', e => {
    if (e.target === paymentModal) closePaymentModal();
  });
}

document.querySelectorAll('input[name="payMethod"]').forEach(radio => {
  radio.addEventListener('change', e => {
    if (!payCardFields) return;
    const isCard = e.target.value === 'Card';
    payCardFields.style.display = isCard ? 'block' : 'none';
    payCardFields.querySelectorAll('input').forEach(inp => { inp.required = isCard; });
  });
});

const paymentCheckoutForm = document.getElementById('paymentCheckoutForm');
if (paymentCheckoutForm) {
  paymentCheckoutForm.addEventListener('submit', e => {
    e.preventDefault();
    const inv = invoices.find(i => i.id === activeInvoiceId);
    if (!inv) return;
    inv.status = 'Paid';
    inv.txn = 'TXN-KLY-' + Math.floor(10000 + Math.random() * 89999);
    saveJSON(STORAGE_KEYS.invoices, invoices);
    closePaymentModal();
    renderInvoices();
  });
}

/* Support Ticket Forms */
function addTicket({ project, priority, subject, desc }) {
  const newTicket = {
    id: 'TKT-' + Math.floor(2042 + Math.random() * 7900),
    project,
    priority,
    subject,
    desc,
    status: 'Open',
    created: new Date().toISOString().slice(0, 10)
  };
  tickets = [newTicket, ...tickets];
  saveJSON(STORAGE_KEYS.tickets, tickets);
  if (portalDashboard && isPortalSignedIn()) renderTickets();
  return newTicket;
}

const portalTicketForm = document.getElementById('portalTicketForm');
if (portalTicketForm) {
  portalTicketForm.addEventListener('submit', e => {
    e.preventDefault();
    addTicket({
      project: document.getElementById('pTicketProject').value,
      priority: document.getElementById('pTicketPriority').value,
      subject: document.getElementById('pTicketSubject').value.trim(),
      desc: document.getElementById('pTicketDesc').value.trim()
    });
    e.currentTarget.reset();
  });
}

const quickTicketForm = document.getElementById('quickTicketForm');
if (quickTicketForm) {
  quickTicketForm.addEventListener('submit', e => {
    e.preventDefault();
    const created = addTicket({
      project: document.getElementById('qTicketCategory').value,
      priority: document.getElementById('qTicketPriority').value,
      subject: document.getElementById('qTicketSubject').value.trim(),
      desc: `${document.getElementById('qTicketDesc').value.trim()} (Reported by ${document.getElementById('qTicketEmail').value.trim()})`
    });
    document.getElementById('quickTicketStatus').textContent =
      `Ticket ${created.id} created (${created.priority}). Open the Client Portal to track resolution.`;
    e.currentTarget.reset();
  });
}

const openPortalTicketsBtn = document.getElementById('openPortalTicketsBtn');
if (openPortalTicketsBtn) {
  openPortalTicketsBtn.addEventListener('click', () => {
    openPortalPage('tickets');
  });
}

renderPortalState();

/* ---------------- 3. FLOATING AI CHATBOT ---------------- */
const chatbotToggle = document.getElementById('chatbotToggle');
const chatbotWindow = document.getElementById('chatbotWindow');
const chatbotMessages = document.getElementById('chatbotMessages');
const chatbotInput = document.getElementById('chatbotInput');

function appendChatMessage(html, sender = 'bot') {
  const div = document.createElement('div');
  div.className = `chat-msg ${sender}`;
  div.innerHTML = html;
  chatbotMessages.appendChild(div);
  chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

function getBotReply(query) {
  const q = query.toLowerCase();
  const home = portalDashboard ? 'index.html' : '';
  const portalUrl = portalDashboard ? '#portal' : 'portal.html';
  if (/(service|offer|capabilit|what do you do|build|engineer|cloud)/.test(q)) {
    return `Klyro offers 4 core capabilities: <strong>Digital Engineering</strong>, <strong>Cloud &amp; Modernization</strong>, <strong>Data &amp; AI</strong>, and <strong>Experience Design</strong>. Explore them in <a href="${home}#services">Services</a> or reach out via <a href="${home}#contact">Let's connect</a>.`;
  }
  if (/(cost|price|estimate|budget|quote|how much)/.test(q)) {
    return `Share your scope and goals in <a href="${home}#contact">Let's connect</a> and our team will prepare a tailored project proposal and timeline.`;
  }
  if (/(portal|login|track|stage|progress|planning|development|testing|register|account)/.test(q)) {
    return `Clients can sign into the <a href="${home}#portal">Client Portal</a> (or create an account on <a href="register.html">New Client Registration</a>) to track live project stages across <strong>Planning → Development → Testing → Completed</strong>.`;
  }
  if (/(pay|payment|invoice|advance|billing|card|upi)/.test(q)) {
    return `Advance payments and milestone invoices are handled securely inside <a href="portal.html?tab=payments">Client Portal → Online Payments</a> via Card, UPI, or Wire Transfer with instant receipt IDs.`;
  }
  if (/(career|job|hiring|apply|role|intern|position)/.test(q)) {
    return `For collaboration or talent inquiries, reach out to <code>klllyyro@gmail.com</code> or message us via <a href="${home}#contact">Let's connect</a>.`;
  }
  if (/(ticket|support|issue|bug|error|help|outage|technical)/.test(q)) {
    return `You can report technical issues immediately using the <a href="${home}#support">Support Ticket System</a> or manage your ticket queue in <a href="portal.html?tab=tickets">Client Portal → Support Tickets</a>.`;
  }
  if (/(contact|email|talk|human|expert|meeting)/.test(q)) {
    return `Reach our team anytime at <code>klllyyro@gmail.com</code> or fill out the enquiry form in <a href="${home}#contact">Let's connect</a>.`;
  }
  return 'I can help with Klyro\'s <strong>services</strong>, <strong>Client Portal &amp; project tracking</strong>, <strong>online payments</strong>, and <strong>technical support tickets</strong>. Pick a topic below or ask a specific question!';
}

function handleChatQuery(text) {
  const clean = text.trim();
  if (!clean) return;
  appendChatMessage(escapeHTML(clean), 'user');
  const typing = document.createElement('div');
  typing.className = 'chat-msg bot';
  typing.innerHTML = '<span class="typing-dots" aria-label="Typing"><i></i><i></i><i></i></span>';
  chatbotMessages.appendChild(typing);
  chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
  setTimeout(() => {
    typing.remove();
    appendChatMessage(getBotReply(clean), 'bot');
  }, 360);
}

function toggleChatbot(forceOpen) {
  const isOpen = typeof forceOpen === 'boolean' ? forceOpen : chatbotWindow.hidden;
  chatbotWindow.hidden = !isOpen;
  chatbotToggle.setAttribute('aria-expanded', String(isOpen));
  if (isOpen && chatbotMessages.children.length === 0) {
    appendChatMessage('Hello! I\'m the <strong>Klyro AI Assistant</strong>. Ask me about our services, client portal, payments, or support tickets.', 'bot');
  }
  if (isOpen) chatbotInput.focus();
}

const chatbotClose = document.getElementById('chatbotClose');
const chatbotForm = document.getElementById('chatbotForm');

if (chatbotToggle && chatbotWindow) {
  chatbotToggle.addEventListener('click', () => toggleChatbot());
}
if (chatbotClose) {
  chatbotClose.addEventListener('click', () => toggleChatbot(false));
}
if (chatbotForm) {
  chatbotForm.addEventListener('submit', e => {
    e.preventDefault();
    handleChatQuery(chatbotInput.value);
    chatbotInput.value = '';
  });
}

document.querySelectorAll('#chatbotSuggestions button').forEach(btn => {
  btn.addEventListener('click', () => handleChatQuery(btn.dataset.q));
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (paymentModal && !paymentModal.hidden) closePaymentModal();
    if (chatbotWindow && !chatbotWindow.hidden) toggleChatbot(false);
  }
});

/* ---------------- 5. FLOATING GOLD PARTICLES CANVAS ---------------- */
function initGoldParticles() {
  const canvas = document.getElementById('goldParticles');
  if (!canvas || reducedMotion) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let rafId = null;
  const isMobile = window.innerWidth < 680;
  const count = isMobile ? 22 : 44;
  const particles = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticle(randomY = false) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + Math.random() * 40,
      r: 0.9 + Math.random() * 2.1,
      vy: 0.18 + Math.random() * 0.42,
      vx: (Math.random() - 0.5) * 0.22,
      alpha: 0.18 + Math.random() * 0.55,
      twinkle: Math.random() * Math.PI * 2
    };
  }

  resize();
  for (let i = 0; i < count; i++) particles.push(createParticle(true));

  function tick() {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y -= p.vy;
      p.x += p.vx + Math.sin(p.twinkle) * 0.12;
      p.twinkle += 0.018;
      if (p.y < -10) particles[i] = createParticle(false);
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      const glowAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.twinkle * 1.4));
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.4);
      grad.addColorStop(0, `rgba(248, 224, 142, ${glowAlpha})`);
      grad.addColorStop(0.5, `rgba(212, 175, 55, ${glowAlpha * 0.45})`);
      grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    rafId = requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  });

  window.addEventListener('resize', resize, { passive: true });
  rafId = requestAnimationFrame(tick);
}

/* ---------------- 6. SCROLL PROGRESS & HEADER ---------------- */
const scrollProgress = document.getElementById('scrollProgress');
const siteHeader = document.querySelector('.site-header');

function updateScrollUI() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const pct = maxScroll > 0 ? Math.min(100, (scrollTop / maxScroll) * 100) : 0;
  if (scrollProgress) scrollProgress.style.width = `${pct}%`;
  if (siteHeader) siteHeader.classList.toggle('scrolled', scrollTop > 34);
}
window.addEventListener('scroll', updateScrollUI, { passive: true });
updateScrollUI();

/* ---------------- 7. 3D HOVER EFFECTS ---------------- */
function bind3DTilt(elements) {
  if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  elements.forEach(card => {
    if (card.dataset.tiltBound) return;
    card.dataset.tiltBound = 'true';
    const hasGSAP = typeof window.gsap !== 'undefined';
    const rotX = hasGSAP ? window.gsap.quickTo(card, 'rotationX', { duration: 0.35, ease: 'power2.out' }) : null;
    const rotY = hasGSAP ? window.gsap.quickTo(card, 'rotationY', { duration: 0.35, ease: 'power2.out' }) : null;

    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      const rx = (0.5 - py) * 9;
      const ry = (px - 0.5) * 9;
      if (hasGSAP) {
        window.gsap.set(card, { transformPerspective: 900 });
        rotX(rx);
        rotY(ry);
      } else {
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
    });

    card.addEventListener('pointerleave', () => {
      if (hasGSAP) {
        rotX(0);
        rotY(0);
      } else {
        card.style.transform = '';
      }
    });
  });
}

/* ---------------- 8. ELEGANT PAGE TRANSITIONS ---------------- */
const pageCurtain = document.getElementById('pageCurtain');

function triggerPageTransition(targetSelector) {
  if (!targetSelector || !targetSelector.startsWith('#')) return;
  if (reducedMotion) {
    const el = document.querySelector(targetSelector);
    if (el) el.scrollIntoView({ behavior: 'auto' });
    return;
  }

  // Prefer Framer Motion transition curtain when loaded
  if (typeof window.__klyroFramerTransition === 'function') {
    window.__klyroFramerTransition(targetSelector);
    return;
  }

  // GSAP fallback transition curtain
  if (typeof window.gsap !== 'undefined' && pageCurtain) {
    const tl = window.gsap.timeline();
    tl.fromTo(pageCurtain, { yPercent: 100, opacity: 1 }, { yPercent: 0, duration: 0.32, ease: 'power3.inOut' })
      .add(() => {
        const el = document.querySelector(targetSelector);
        if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
      })
      .to(pageCurtain, { yPercent: -100, duration: 0.38, ease: 'power3.inOut', delay: 0.08 })
      .set(pageCurtain, { yPercent: 100, opacity: 0 });
    return;
  }

  const el = document.querySelector(targetSelector);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

document.querySelectorAll('a[data-transition]').forEach(link => {
  link.addEventListener('click', e => {
    const href = link.getAttribute('href');
    if (href && href.startsWith('#') && href.length > 1) {
      e.preventDefault();
      triggerPageTransition(href);
    }
  });
});

/* ---------------- 9. LUXURY LOADER, ANIMATED TEXT & GSAP SCROLL REVEALS ---------------- */
function splitHeroTitleWords() {
  const title = document.querySelector('.animate-text');
  if (!title || title.dataset.splitDone) return;
  title.dataset.splitDone = 'true';
  title.childNodes.forEach(node => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else {
          const span = document.createElement('span');
          span.className = 'hero-word';
          span.textContent = part;
          frag.appendChild(span);
        }
      });
      node.replaceWith(frag);
    }
  });
}

function runHeroAndScrollAnimations() {
  splitHeroTitleWords();
  bind3DTilt(document.querySelectorAll('.tilt-card'));

  if (reducedMotion || typeof window.gsap === 'undefined') return;
  const { gsap, ScrollTrigger } = window;
  if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  // Hero entrance timeline
  const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  heroTl
    .from('.hero-copy .eyebrow', { y: 18, opacity: 0, duration: 0.55 })
    .from('.hero-word, .hero h1 em', { y: 34, opacity: 0, stagger: 0.07, duration: 0.7 }, '-=0.35')
    .from('.hero-lead', { y: 20, opacity: 0, duration: 0.6 }, '-=0.45')
    .from('.hero-actions', { y: 18, opacity: 0, duration: 0.55 }, '-=0.4')
    .from('.hero-visual .visual-core, .hero-visual .visual-card', { scale: 0.9, opacity: 0, stagger: 0.08, duration: 0.65 }, '-=0.55');

  if (!ScrollTrigger) return;

  // Animated headings on scroll
  gsap.utils.toArray('.animate-heading').forEach(heading => {
    gsap.from(heading, {
      y: 28,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      scrollTrigger: { trigger: heading, start: 'top 86%', once: true }
    });
  });

  // Staggered card & panel reveals
  const revealGroups = [
    '.capability-grid article',
    '.portal-login-card',
    '.support-sla div',
    '.industry-list a',
    '.solution-stats div',
    '.insight-grid article',
    '.contact-inner > *'
  ];

  revealGroups.forEach(selector => {
    const items = gsap.utils.toArray(selector);
    if (!items.length) return;
    gsap.from(items, {
      y: 26,
      opacity: 0,
      duration: 0.65,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: items[0], start: 'top 86%', once: true }
    });
  });
}

function dismissLoaderFallback() {
  const loader = document.getElementById('luxuryLoader');
  if (!loader || loader.classList.contains('is-done')) return;
  if (typeof window.gsap !== 'undefined' && !reducedMotion) {
    window.gsap.to(loader, {
      opacity: 0,
      duration: 0.55,
      ease: 'power2.out',
      onComplete: () => {
        loader.classList.add('is-done');
        document.body.classList.remove('is-loading');
        runHeroAndScrollAnimations();
      }
    });
  } else {
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    runHeroAndScrollAnimations();
  }
}

window.addEventListener('klyro:loader-done', runHeroAndScrollAnimations, { once: true });

function bootAnimations() {
  initGoldParticles();
  setTimeout(() => {
    dismissLoaderFallback();
  }, 1250);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootAnimations);
} else {
  bootAnimations();
}
