/* ============================================================
   Slide content data, service info, and simulation prompts
   ============================================================ */

/**
 * ServiceInfo objects for all 7 AgentCore services.
 * Each contains: id, name, tagline, capabilities, useCaseExample, icon, color
 */
const ServiceInfoData = {
  runtime: {
    id: 'runtime',
    name: 'AgentCore Runtime',
    tagline: 'Managed infrastructure to run agents at any scale with zero operational overhead.',
    capabilities: [
      'Auto-scaling agent execution with built-in load balancing',
      'Multi-framework support — bring your own agent code or use built-in orchestrators',
      'Session management with configurable timeouts and concurrency limits',
      'Built-in retry logic and graceful degradation for downstream failures',
    ],
    useCaseExample: 'A financial services firm deploys 200+ specialized agents handling loan applications, fraud detection, and customer inquiries — all running on AgentCore Runtime without managing a single server.',
    icon: '⚡',
    color: '#FF9900',
  },
  memory: {
    id: 'memory',
    name: 'AgentCore Memory',
    tagline: 'Persistent, queryable memory that gives agents context across conversations.',
    capabilities: [
      'Long-term memory storage with semantic search and retrieval',
      'Conversation history management with automatic summarization',
      'Shared memory pools for multi-agent collaboration',
      'Configurable retention policies and memory scoping per user or session',
    ],
    useCaseExample: 'A healthcare assistant remembers patient preferences, past interactions, and care plan details across months of conversations — providing personalized responses without re-asking questions.',
    icon: '🧠',
    color: '#44B8FF',
  },
  gateway: {
    id: 'gateway',
    name: 'AgentCore Gateway',
    tagline: 'Secure, managed access to external tools and APIs for your agents.',
    capabilities: [
      'Unified tool registry with schema validation and versioning',
      'Built-in authentication management for third-party APIs',
      'Rate limiting and circuit breaker patterns for external calls',
      'Audit logging of every tool invocation for compliance',
    ],
    useCaseExample: 'A sales agent connects to Salesforce, Slack, and an internal pricing API through Gateway — each tool call is authenticated, rate-limited, and fully auditable without custom integration code.',
    icon: '🔌',
    color: '#7B61FF',
  },
  'code-interpreter': {
    id: 'code-interpreter',
    name: 'Code Interpreter',
    tagline: 'Sandboxed code execution that lets agents analyze data and run computations safely.',
    capabilities: [
      'Secure sandboxed Python and JavaScript execution environments',
      'File upload and download support for data processing workflows',
      'Pre-installed data science libraries (pandas, numpy, matplotlib)',
      'Automatic resource limits and execution timeouts for safety',
    ],
    useCaseExample: 'A data analyst agent receives a CSV of quarterly revenue, writes Python code to generate trend charts and statistical summaries, and returns the results — all within a secure sandbox.',
    icon: '💻',
    color: '#00C48C',
  },
  browser: {
    id: 'browser',
    name: 'AgentCore Browser',
    tagline: 'Web browsing capabilities that let agents access and interact with live web content.',
    capabilities: [
      'Headless browser sessions for navigating and extracting web content',
      'Structured data extraction from web pages with configurable selectors',
      'Screenshot capture for visual verification and reporting',
      'Session isolation and security controls to prevent data leakage',
    ],
    useCaseExample: 'A competitive intelligence agent browses competitor pricing pages daily, extracts structured pricing data, and compiles a comparison report — all without human intervention.',
    icon: '🌐',
    color: '#FF6B6B',
  },
  observability: {
    id: 'observability',
    name: 'Observability',
    tagline: 'End-to-end visibility into agent behavior, performance, and decision-making.',
    capabilities: [
      'Distributed tracing across agent reasoning steps and tool calls',
      'Real-time dashboards for latency, throughput, and error rates',
      'LLM token usage tracking and cost attribution per agent',
      'Anomaly detection alerts for unexpected agent behavior patterns',
    ],
    useCaseExample: 'An operations team monitors 50 production agents in real time, catches a sudden spike in token usage from a misconfigured prompt, and rolls back the change — all from a single dashboard.',
    icon: '📊',
    color: '#FFD93D',
  },
  identity: {
    id: 'identity',
    name: 'Identity',
    tagline: 'Fine-grained access control that ensures agents only do what they are authorized to do.',
    capabilities: [
      'Role-based access control (RBAC) for agent permissions',
      'Per-tool authorization policies with least-privilege defaults',
      'User identity propagation so agents act on behalf of authenticated users',
      'Audit trail of all authorization decisions for compliance',
    ],
    useCaseExample: 'A multi-tenant SaaS platform ensures each customer\'s agent can only access that customer\'s data and approved tools — enforced automatically by Identity policies, not application code.',
    icon: '🔐',
    color: '#A0A0A0',
  },
};

/**
 * Pre-loaded simulation prompts with responses and servicesUsed.
 * Used by the SimulationPanel to demonstrate AgentCore capabilities.
 */
const PreloadedPrompts = [
  {
    text: 'What were the key points from my last meeting?',
    response: 'Based on your meeting notes from March 12, the key discussion points were: (1) Q3 product roadmap prioritization — the team agreed to focus on API v2 and mobile SDK, (2) Budget reallocation of $150K from infrastructure to R&D, and (3) Next steps include a follow-up with the engineering leads by end of week.',
    servicesUsed: ['runtime', 'memory'],
  },
  {
    text: 'Analyze this quarter\'s sales data and find trends',
    response: 'I\'ve analyzed the Q3 sales dataset. Key findings: Revenue is up 12% quarter-over-quarter, driven primarily by enterprise tier growth (+23%). The mid-market segment is flat. Churn rate decreased from 4.2% to 3.1%. Top-performing region: US West (+18%). I\'ve generated a trend chart — would you like me to break down by product line?',
    servicesUsed: ['runtime', 'code-interpreter', 'memory'],
  },
  {
    text: 'Check the competitor\'s latest pricing page and summarize changes',
    response: 'I\'ve browsed their public pricing page. Here\'s what changed since last month: They introduced a new "Starter" tier at $29/mo (previously $49), reduced the Enterprise tier from $299 to $249/mo, and added a usage-based add-on for API calls at $0.002/call. Their free tier now includes 1,000 API calls (up from 500). This could impact our mid-market positioning.',
    servicesUsed: ['runtime', 'browser', 'gateway'],
  },
];

/**
 * Helper: build a service-detail slide from a ServiceInfo object.
 */
function buildServiceSlide(info) {
  return {
    id: `service-${info.id}`,
    type: 'service-detail',
    title: info.name,
    subtitle: info.tagline,
    serviceId: info.id,
    bullets: info.capabilities,
    icon: info.icon,
    color: info.color,
    useCaseExample: info.useCaseExample,
    notes: `Detail slide for ${info.name}`,
  };
}

/**
 * All slide definitions in presentation order.
 */
const SlidesData = [
  /* 0 — Title */
  {
    id: 'title',
    type: 'content',
    title: 'Amazon Bedrock AgentCore',
    subtitle: 'Build, deploy, and operate AI agents at scale',
    content: '<p class="tagline">The fully managed platform for the complete agent lifecycle</p>',
    notes: 'Opening slide — set the stage for the AgentCore story.',
  },

  /* 1 — Problem */
  {
    id: 'problem',
    type: 'content',
    title: 'The Problem',
    subtitle: 'Building production AI agents is hard',
    bullets: [
      'Infrastructure complexity — scaling, orchestration, and reliability are table stakes but consume engineering time',
      'Tool integration sprawl — every external API needs custom auth, error handling, and rate limiting',
      'No memory by default — agents forget context between sessions, degrading user experience',
      'Observability gaps — when an agent misbehaves, debugging across LLM calls, tools, and memory is painful',
      'Security and compliance — ensuring agents only access authorized data requires bespoke policy layers',
    ],
    notes: 'Paint the pain. Executives should nod along recognizing these challenges.',
  },

  /* 2 — Solution Overview */
  {
    id: 'solution-overview',
    type: 'content',
    title: 'Introducing AgentCore',
    subtitle: 'A unified platform for the complete agent lifecycle',
    bullets: [
      'Managed Runtime — deploy agents without managing servers, auto-scale from zero to millions of requests',
      'Persistent Memory — give agents long-term context that spans conversations and sessions',
      'Secure Gateway — connect to any tool or API with built-in auth, rate limiting, and audit logging',
      'Code Interpreter — let agents run code safely in sandboxed environments',
      'Browser Access — enable agents to navigate and extract information from the live web',
      'Full Observability — trace every reasoning step, tool call, and token across the entire agent lifecycle',
      'Identity & Access Control — enforce least-privilege permissions so agents only do what they should',
    ],
    notes: 'High-level value prop. Each bullet maps to a service we will deep-dive into.',
  },

  /* 3 — Architecture Diagram (interactive) */
  {
    id: 'architecture',
    type: 'architecture',
    title: 'How It All Fits Together',
    subtitle: 'Interactive Architecture Overview',
    notes: 'Click on any service to explore. Hover connections to see data flows.',
  },

  /* 4–10 — Service Detail Slides */
  buildServiceSlide(ServiceInfoData.runtime),
  buildServiceSlide(ServiceInfoData.memory),
  buildServiceSlide(ServiceInfoData.gateway),
  buildServiceSlide(ServiceInfoData['code-interpreter']),
  buildServiceSlide(ServiceInfoData.browser),
  buildServiceSlide(ServiceInfoData.observability),
  buildServiceSlide(ServiceInfoData.identity),

  /* 11 — Workflow Animation */
  {
    id: 'workflow',
    type: 'workflow',
    title: 'Request Flow in Action',
    subtitle: 'Watch how a customer service agent processes a request through AgentCore',
    notes: 'Animated workflow — click Play to start, Pause to stop, Reset to restart.',
  },

  /* 12 — Use Cases */
  {
    id: 'use-cases',
    type: 'content',
    title: 'Real-World Use Cases',
    subtitle: 'How customers are using AgentCore today',
    bullets: [
      '<strong>Customer Service Agent</strong> — Resolves support tickets end-to-end by looking up order history (Memory), calling shipping APIs (Gateway), and escalating complex issues to humans when confidence is low',
      '<strong>Data Analysis Agent</strong> — Ingests raw datasets, writes and executes analysis code (Code Interpreter), generates visualizations, and delivers insights in natural language',
      '<strong>Code Review Assistant</strong> — Reviews pull requests by browsing documentation (Browser), checking coding standards, running static analysis (Code Interpreter), and posting inline comments via GitHub API (Gateway)',
    ],
    notes: 'Three concrete scenarios that resonate with different buyer personas.',
  },

  /* 13 — Getting Started */
  {
    id: 'getting-started',
    type: 'content',
    title: 'Getting Started',
    subtitle: 'Your path to production agents',
    bullets: [
      '<strong>Step 1: Explore</strong> — Try AgentCore in the AWS Console with a sample agent template',
      '<strong>Step 2: Build</strong> — Bring your own agent code or use the built-in orchestrator with your preferred LLM',
      '<strong>Step 3: Connect</strong> — Register your tools in Gateway and configure Memory for your use case',
      '<strong>Step 4: Deploy</strong> — Push to production with auto-scaling Runtime and full Observability from day one',
      '<strong>Step 5: Iterate</strong> — Use tracing and dashboards to optimize agent performance and reduce costs',
    ],
    notes: 'Clear adoption path. Keep it simple — five steps to production.',
  },

  /* 14 — Closing */
  {
    id: 'closing',
    type: 'content',
    title: 'Let\'s Build Together',
    subtitle: 'The future of AI agents starts here',
    content: '<div class="closing-cta"><p>Ready to get started? Reach out to your AWS account team or visit:</p><p class="cta-link">aws.amazon.com/bedrock/agentcore</p><p class="contact-placeholder">Eleftherios Chaniotakis · elchanio@amazon.com · +30 6942 981 330</p></div>',
    notes: 'Call to action. Presenter fills in their own contact details.',
  },
];

/* ============================================================
   Simulation slide (inserted after use-cases, before getting-started)
   We splice it in so the main array stays readable above.
   ============================================================ */
SlidesData.splice(13, 0, {
  id: 'simulation',
  type: 'simulation',
  title: 'See It In Action',
  subtitle: 'Live Agent Simulation',
  notes: 'Interactive demo — type a prompt or pick a pre-loaded example.',
});

/* ============================================================
   Exports (for Node.js / test environments)
   ============================================================ */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SlidesData, ServiceInfoData, PreloadedPrompts, buildServiceSlide };
}
