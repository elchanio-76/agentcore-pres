/* ============================================================
   ArchitectureDiagram — Interactive SVG architecture diagram
   Renders 7 service nodes around a central "Agent" hub with
   connection lines, click expand/collapse, hover tooltips,
   and sequential entry animation.
   ============================================================ */
const ArchitectureDiagram = (function () {
  /* --- Service metadata (mirrors ServiceInfoData keys) --- */
  const SERVICES = [
    { id: 'runtime',          label: 'Runtime',          icon: '⚡', color: '#FF9900' },
    { id: 'memory',           label: 'Memory',           icon: '🧠', color: '#44B8FF' },
    { id: 'gateway',          label: 'Gateway',          icon: '🔌', color: '#7B61FF' },
    { id: 'code-interpreter', label: 'Code Interpreter', icon: '💻', color: '#00C48C' },
    { id: 'browser',          label: 'Browser',          icon: '🌐', color: '#FF6B6B' },
    { id: 'observability',    label: 'Observability',    icon: '📊', color: '#FFD93D' },
    { id: 'identity',         label: 'Identity',         icon: '🔐', color: '#A0A0A0' },
  ];

  /* --- Connections between services (bidirectional data flows) --- */
  const CONNECTIONS = [
    { id: 'runtime-memory',       from: 'runtime',      to: 'memory',           desc: 'Agent loads and stores conversation context' },
    { id: 'runtime-gateway',      from: 'runtime',      to: 'gateway',          desc: 'Agent invokes external tools via Gateway' },
    { id: 'runtime-code',         from: 'runtime',      to: 'code-interpreter', desc: 'Agent executes code in sandboxed environment' },
    { id: 'runtime-browser',      from: 'runtime',      to: 'browser',          desc: 'Agent browses web pages for live data' },
    { id: 'runtime-observability', from: 'runtime',     to: 'observability',    desc: 'All agent actions are traced and monitored' },
    { id: 'runtime-identity',     from: 'runtime',      to: 'identity',         desc: 'Agent permissions verified before each action' },
    { id: 'gateway-identity',     from: 'gateway',      to: 'identity',         desc: 'Tool access authorized via Identity policies' },
    { id: 'memory-identity',      from: 'memory',       to: 'identity',         desc: 'Memory access scoped by user identity' },
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CX = 450;  // center x
  const CY = 300;  // center y
  const RADIUS = 220; // orbit radius for service nodes
  const NODE_R = 50;  // service node circle radius

  /* --- Internal state --- */
  let containerEl = null;
  let svgEl = null;
  let expandedServiceId = null;
  let tooltipEl = null;
  let entryPlayed = false;
  let servicePositions = {}; // { id: { x, y } }

  /* --- Helpers --- */
  function svgCreate(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  function getServicePos(index) {
    const angle = (2 * Math.PI * index) / SERVICES.length - Math.PI / 2;
    return { x: CX + RADIUS * Math.cos(angle), y: CY + RADIUS * Math.sin(angle) };
  }

  /* --- Tooltip --- */
  function createTooltip() {
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'arch-tooltip';
    tooltipEl.style.cssText =
      'position:absolute;pointer-events:none;background:#161B22;color:#E6EDF3;' +
      'padding:8px 14px;border-radius:6px;font-size:0.85rem;max-width:260px;' +
      'border:1px solid rgba(255,255,255,0.1);opacity:0;transition:opacity 0.2s;z-index:50;';
    containerEl.appendChild(tooltipEl);
  }

  function showTooltip(text, x, y) {
    if (!tooltipEl) return;
    tooltipEl.textContent = text;
    tooltipEl.style.left = x + 'px';
    tooltipEl.style.top = (y - 40) + 'px';
    tooltipEl.style.opacity = '1';
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.style.opacity = '0';
  }

  /* --- Detail panel (expand) --- */
  function createDetailPanel(service) {
    const info = (typeof ServiceInfoData !== 'undefined') ? ServiceInfoData[service.id] : null;
    const panel = document.createElement('div');
    panel.className = 'arch-detail-panel';
    panel.dataset.serviceId = service.id;
    panel.style.cssText =
      'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);' +
      'background:#161B22;border:2px solid ' + service.color + ';border-radius:12px;' +
      'padding:24px 32px;max-width:420px;width:90%;z-index:40;opacity:0;' +
      'transition:opacity 0.3s ease;pointer-events:auto;';

    let html = `<h3 style="color:${service.color};margin-bottom:8px;font-size:1.2rem;">${service.icon} ${service.label}</h3>`;
    if (info) {
      html += `<p style="color:#8B949E;font-size:0.9rem;margin-bottom:10px;">${info.tagline}</p>`;
      html += '<ul style="list-style:none;padding:0;margin:0;">';
      info.capabilities.forEach(c => {
        html += `<li style="color:#E6EDF3;font-size:0.85rem;padding:3px 0;">• ${c}</li>`;
      });
      html += '</ul>';
    } else {
      html += `<p style="color:#8B949E;font-size:0.9rem;">Service details for ${service.label}</p>`;
    }
    panel.innerHTML = html;

    // Close button (appended after innerHTML so it doesn't get wiped)
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText =
      'position:absolute;top:10px;right:14px;background:none;border:none;' +
      'color:#8B949E;font-size:1.2rem;cursor:pointer;line-height:1;padding:4px;' +
      'transition:color 0.2s ease;';
    closeBtn.addEventListener('mouseenter', () => { closeBtn.style.color = '#E6EDF3'; });
    closeBtn.addEventListener('mouseleave', () => { closeBtn.style.color = '#8B949E'; });
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      collapseService(service.id);
    });
    panel.appendChild(closeBtn);

    return panel;
  }

  /* --- Render SVG --- */
  function renderSVG() {
    svgEl = svgCreate('svg', {
      viewBox: '0 0 900 600',
      width: '100%',
      height: '100%',
      style: 'max-width:900px;max-height:600px;',
    });

    // Defs for glow filter
    const defs = svgCreate('defs');
    const filter = svgCreate('filter', { id: 'glow' });
    const blur = svgCreate('feGaussianBlur', { stdDeviation: '3', result: 'coloredBlur' });
    const merge = svgCreate('feMerge');
    const mn1 = svgCreate('feMergeNode', { in: 'coloredBlur' });
    const mn2 = svgCreate('feMergeNode', { in: 'SourceGraphic' });
    merge.appendChild(mn1);
    merge.appendChild(mn2);
    filter.appendChild(blur);
    filter.appendChild(merge);
    defs.appendChild(filter);
    svgEl.appendChild(defs);

    // Connection lines group (rendered first so they sit behind nodes)
    const connGroup = svgCreate('g', { class: 'arch-connections' });
    svgEl.appendChild(connGroup);

    // Compute positions
    SERVICES.forEach((svc, i) => {
      servicePositions[svc.id] = getServicePos(i);
    });

    // Draw connections
    CONNECTIONS.forEach(conn => {
      const from = servicePositions[conn.from];
      const to = servicePositions[conn.to];
      if (!from || !to) return;

      // Invisible wider hit area for hover
      const hitLine = svgCreate('line', {
        x1: from.x, y1: from.y, x2: to.x, y2: to.y,
        stroke: 'transparent', 'stroke-width': '14',
        class: 'arch-conn-hit', 'data-conn-id': conn.id,
        style: 'cursor:pointer;',
      });

      // Visible line
      const line = svgCreate('line', {
        x1: from.x, y1: from.y, x2: to.x, y2: to.y,
        stroke: 'rgba(255,255,255,0.12)', 'stroke-width': '2',
        'stroke-dasharray': '6,4',
        class: 'arch-conn-line', 'data-conn-id': conn.id,
      });

      connGroup.appendChild(line);
      connGroup.appendChild(hitLine);

      // Hover events
      hitLine.addEventListener('mouseenter', (e) => {
        highlightConnection(conn.id);
        const rect = containerEl.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        showTooltip(conn.desc, mx, my);
      });
      hitLine.addEventListener('mousemove', (e) => {
        const rect = containerEl.getBoundingClientRect();
        showTooltip(conn.desc, e.clientX - rect.left, e.clientY - rect.top);
      });
      hitLine.addEventListener('mouseleave', () => {
        unhighlightConnection(conn.id);
        hideTooltip();
      });
    });

    // Central hub
    const hubGroup = svgCreate('g', { class: 'arch-hub' });
    const hubCircle = svgCreate('circle', {
      cx: CX, cy: CY, r: '60',
      fill: '#0D1117', stroke: '#FF9900', 'stroke-width': '3',
      filter: 'url(#glow)',
    });
    hubGroup.appendChild(hubCircle);
    const hubText = svgCreate('text', {
      x: CX, y: CY - 8, fill: '#FF9900',
      'text-anchor': 'middle', 'font-size': '16', 'font-weight': '700',
    });
    hubText.textContent = 'Agent';
    hubGroup.appendChild(hubText);
    const hubSub = svgCreate('text', {
      x: CX, y: CY + 14, fill: '#8B949E',
      'text-anchor': 'middle', 'font-size': '11',
    });
    hubSub.textContent = 'Orchestration';
    hubGroup.appendChild(hubSub);
    svgEl.appendChild(hubGroup);

    // Service nodes
    SERVICES.forEach((svc, i) => {
      const pos = servicePositions[svc.id];
      const g = svgCreate('g', {
        class: 'arch-service-node',
        'data-service-id': svc.id,
        style: 'cursor:pointer;opacity:0;',
      });

      const circle = svgCreate('circle', {
        cx: pos.x, cy: pos.y, r: NODE_R,
        fill: '#0D1117', stroke: svc.color, 'stroke-width': '2.5',
      });
      g.appendChild(circle);

      // Icon (emoji via foreignObject)
      const fo = svgCreate('foreignObject', {
        x: pos.x - 14, y: pos.y - 22, width: '28', height: '28',
      });
      const iconDiv = document.createElement('div');
      iconDiv.style.cssText = 'font-size:22px;text-align:center;line-height:28px;';
      iconDiv.textContent = svc.icon;
      fo.appendChild(iconDiv);
      g.appendChild(fo);

      // Label
      const label = svgCreate('text', {
        x: pos.x, y: pos.y + 18, fill: '#E6EDF3',
        'text-anchor': 'middle', 'font-size': '11', 'font-weight': '600',
      });
      label.textContent = svc.label;
      g.appendChild(label);

      // Click handler
      g.addEventListener('click', () => {
        if (expandedServiceId === svc.id) {
          collapseService(svc.id);
        } else {
          if (expandedServiceId) collapseService(expandedServiceId);
          expandService(svc.id);
        }
      });

      svgEl.appendChild(g);
    });

    containerEl.appendChild(svgEl);
  }

  /* --- Connection highlighting --- */
  function highlightConnection(connId) {
    if (!svgEl) return;
    const lines = svgEl.querySelectorAll(`.arch-conn-line[data-conn-id="${connId}"]`);
    lines.forEach(l => {
      l.setAttribute('stroke', '#FF9900');
      l.setAttribute('stroke-width', '3');
      l.setAttribute('stroke-dasharray', 'none');
      l.setAttribute('filter', 'url(#glow)');
    });
    // Highlight connected service nodes
    const conn = CONNECTIONS.find(c => c.id === connId);
    if (conn) {
      [conn.from, conn.to].forEach(sid => {
        const node = svgEl.querySelector(`.arch-service-node[data-service-id="${sid}"] circle`);
        if (node) node.setAttribute('filter', 'url(#glow)');
      });
    }
  }

  function unhighlightConnection(connId) {
    if (!svgEl) return;
    const lines = svgEl.querySelectorAll(`.arch-conn-line[data-conn-id="${connId}"]`);
    lines.forEach(l => {
      l.setAttribute('stroke', 'rgba(255,255,255,0.12)');
      l.setAttribute('stroke-width', '2');
      l.setAttribute('stroke-dasharray', '6,4');
      l.removeAttribute('filter');
    });
    const conn = CONNECTIONS.find(c => c.id === connId);
    if (conn) {
      [conn.from, conn.to].forEach(sid => {
        const node = svgEl.querySelector(`.arch-service-node[data-service-id="${sid}"] circle`);
        if (node) node.removeAttribute('filter');
      });
    }
  }

  /* --- Expand / Collapse --- */
  function expandService(serviceId) {
    const svc = SERVICES.find(s => s.id === serviceId);
    if (!svc) return;
    expandedServiceId = serviceId;

    // Highlight the node
    const nodeCircle = svgEl.querySelector(`.arch-service-node[data-service-id="${serviceId}"] circle`);
    if (nodeCircle) {
      nodeCircle.setAttribute('stroke-width', '4');
      nodeCircle.setAttribute('filter', 'url(#glow)');
    }

    // Show detail panel
    const panel = createDetailPanel(svc);
    containerEl.appendChild(panel);
    // Trigger reflow then fade in
    void panel.offsetWidth;
    panel.style.opacity = '1';
  }

  function collapseService(serviceId) {
    if (expandedServiceId !== serviceId) return;
    expandedServiceId = null;

    // Un-highlight node
    const nodeCircle = svgEl.querySelector(`.arch-service-node[data-service-id="${serviceId}"] circle`);
    if (nodeCircle) {
      nodeCircle.setAttribute('stroke-width', '2.5');
      nodeCircle.removeAttribute('filter');
    }

    // Remove detail panel
    const panel = containerEl.querySelector(`.arch-detail-panel[data-service-id="${serviceId}"]`);
    if (panel) {
      panel.style.opacity = '0';
      setTimeout(() => panel.remove(), 300);
    }
  }

  /* --- Entry animation (sequential reveal) --- */
  function playEntryAnimation() {
    if (!svgEl) return;
    const nodes = svgEl.querySelectorAll('.arch-service-node');
    nodes.forEach((node, i) => {
      setTimeout(() => {
        node.style.transition = 'opacity 0.4s ease';
        node.style.opacity = '1';
      }, 150 * i);
    });

    // Animate connections after nodes
    const connLines = svgEl.querySelectorAll('.arch-conn-line');
    const delay = 150 * SERVICES.length + 200;
    connLines.forEach((line, i) => {
      line.style.opacity = '0';
      line.style.transition = 'opacity 0.3s ease';
      setTimeout(() => { line.style.opacity = '1'; }, delay + 80 * i);
    });

    entryPlayed = true;
  }

  /* --- Public API --- */
  function init(container) {
    if (!container) return;
    containerEl = container;
    containerEl.style.position = 'relative';
    containerEl.innerHTML = '';
    expandedServiceId = null;
    entryPlayed = false;
    servicePositions = {};
    svgEl = null;

    createTooltip();
    renderSVG();
    playEntryAnimation();
  }

  function getExpandedService() {
    return expandedServiceId;
  }

  function getConnections() {
    return CONNECTIONS.slice();
  }

  function getServices() {
    return SERVICES.slice();
  }

  return {
    init,
    expandService,
    collapseService,
    highlightConnection,
    playEntryAnimation,
    getExpandedService,
    getConnections,
    getServices,
  };
})();

/* --- Exports for Node.js / test environments --- */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ArchitectureDiagram };
}
