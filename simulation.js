/* ============================================================
   SimulationPanel — interactive agent simulation experience
   ============================================================ */
const SimulationPanel = (function () {
  /* --- State --- */
  let containerEl = null;
  let inputEl = null;
  let responseEl = null;
  let promptButtonsEl = null;
  let serviceIndicatorsEl = null;
  let isTyping = false;
  let typingTimer = null;
  let activeServices = [];

  const TYPING_SPEED_MS = 30; // ~30ms per character

  /* --- Fallback response for custom / unrecognized prompts --- */
  const FALLBACK_RESPONSE = {
    response: 'I\'ve received your request and I\'m processing it now. AgentCore coordinates across Runtime for orchestration, Memory for context retrieval, and Gateway for any external tool calls needed to fulfill this request. The response would be tailored to your specific query using the full suite of AgentCore services.',
    servicesUsed: ['runtime', 'memory', 'gateway'],
  };

  /* --- Helpers --- */

  /** Find a matching preloaded prompt or return the fallback. */
  function matchPrompt(text) {
    const prompts = (typeof PreloadedPrompts !== 'undefined') ? PreloadedPrompts : [];
    const normalised = text.trim().toLowerCase();
    for (let i = 0; i < prompts.length; i++) {
      if (prompts[i].text.trim().toLowerCase() === normalised) {
        return prompts[i];
      }
    }
    return FALLBACK_RESPONSE;
  }

  /** Render the simulation panel DOM into the container. */
  function buildUI(container) {
    container.innerHTML = '';
    container.className = 'sim-panel';

    // Service indicator lights row
    serviceIndicatorsEl = document.createElement('div');
    serviceIndicatorsEl.className = 'sim-service-indicators';
    const services = (typeof ServiceInfoData !== 'undefined') ? ServiceInfoData : {};
    Object.keys(services).forEach(function (key) {
      const svc = services[key];
      const indicator = document.createElement('span');
      indicator.className = 'sim-indicator';
      indicator.dataset.service = svc.id;
      indicator.textContent = svc.icon + ' ' + svc.name;
      indicator.style.setProperty('--svc-color', svc.color);
      serviceIndicatorsEl.appendChild(indicator);
    });
    container.appendChild(serviceIndicatorsEl);

    // Response area
    responseEl = document.createElement('div');
    responseEl.className = 'sim-response';
    responseEl.setAttribute('aria-live', 'polite');
    container.appendChild(responseEl);

    // Pre-loaded prompt buttons
    promptButtonsEl = document.createElement('div');
    promptButtonsEl.className = 'sim-preloaded';
    const prompts = (typeof PreloadedPrompts !== 'undefined') ? PreloadedPrompts : [];
    prompts.forEach(function (p, idx) {
      var btn = document.createElement('button');
      btn.className = 'sim-preloaded-btn';
      btn.textContent = p.text;
      btn.addEventListener('click', function () { selectPreloaded(idx); });
      promptButtonsEl.appendChild(btn);
    });
    container.appendChild(promptButtonsEl);

    // Input row
    var inputRow = document.createElement('div');
    inputRow.className = 'sim-input-row';
    inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'sim-input';
    inputEl.placeholder = 'Type a prompt and press Enter…';
    inputEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitPrompt(inputEl.value);
      }
    });
    var sendBtn = document.createElement('button');
    sendBtn.className = 'sim-send-btn';
    sendBtn.textContent = 'Send';
    sendBtn.addEventListener('click', function () { submitPrompt(inputEl.value); });
    inputRow.appendChild(inputEl);
    inputRow.appendChild(sendBtn);
    container.appendChild(inputRow);
  }

  /** Activate service indicator lights for the given service IDs. */
  function setActiveServices(serviceIds) {
    activeServices = serviceIds || [];
    if (!serviceIndicatorsEl) return;
    var indicators = serviceIndicatorsEl.querySelectorAll('.sim-indicator');
    indicators.forEach(function (el) {
      var isActive = activeServices.indexOf(el.dataset.service) !== -1;
      el.classList.toggle('active', isActive);
    });
  }

  /** Clear all service indicator lights. */
  function clearServices() {
    setActiveServices([]);
  }

  /** Display response text with a typing animation. */
  function typeResponse(text, servicesUsed, callback) {
    if (!responseEl) return;
    isTyping = true;
    responseEl.textContent = '';
    responseEl.classList.add('typing');

    // Light up services sequentially as typing progresses
    var svcInterval = text.length > 0 ? Math.floor(text.length / (servicesUsed.length || 1)) : 1;
    var activatedCount = 0;

    var charIndex = 0;
    typingTimer = setInterval(function () {
      if (charIndex < text.length) {
        responseEl.textContent += text[charIndex];
        charIndex++;

        // Activate next service at evenly spaced intervals
        if (servicesUsed.length > 0 && activatedCount < servicesUsed.length) {
          if (charIndex >= svcInterval * (activatedCount + 1) || charIndex === text.length) {
            var partial = servicesUsed.slice(0, activatedCount + 1);
            setActiveServices(partial);
            activatedCount++;
          }
        }
      } else {
        clearInterval(typingTimer);
        typingTimer = null;
        isTyping = false;
        responseEl.classList.remove('typing');
        // Ensure all services are lit at the end
        setActiveServices(servicesUsed);
        if (callback) callback();
      }
    }, TYPING_SPEED_MS);
  }

  /** Stop any in-progress typing animation. */
  function cancelTyping() {
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
    isTyping = false;
    if (responseEl) responseEl.classList.remove('typing');
  }

  /* --- Public API --- */

  /** Initialise the simulation panel inside the given container element. */
  function init(container) {
    if (!container) return;
    containerEl = container;
    buildUI(container);
    clearServices();
  }

  /** Submit a prompt string and display the simulated response. */
  function submitPrompt(text) {
    if (!text || !text.trim()) return;
    cancelTyping();
    clearServices();

    var matched = matchPrompt(text);
    if (inputEl) inputEl.value = '';
    typeResponse(matched.response, matched.servicesUsed);
  }

  /** Select a pre-loaded prompt by index, auto-fill input, and trigger response. */
  function selectPreloaded(index) {
    var prompts = (typeof PreloadedPrompts !== 'undefined') ? PreloadedPrompts : [];
    if (index < 0 || index >= prompts.length) return;
    var prompt = prompts[index];

    cancelTyping();
    clearServices();

    if (inputEl) inputEl.value = prompt.text;
    typeResponse(prompt.response, prompt.servicesUsed);
  }

  /** Return the list of currently active service IDs. */
  function getActiveServices() {
    return activeServices.slice();
  }

  return {
    init: init,
    submitPrompt: submitPrompt,
    selectPreloaded: selectPreloaded,
    getActiveServices: getActiveServices,
  };
})();

/* === Exports (for Node.js / test environments) === */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SimulationPanel };
}
