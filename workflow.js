/* ============================================================
   WorkflowAnimator — Step-by-step animation controller
   State machine: idle → playing → paused → playing → completed
   Highlights services as animated requests flow through them,
   with Play/Pause/Reset controls and completion summary.
   ============================================================ */
const WorkflowAnimator = (function () {
  /* --- State --- */
  const STATE = { IDLE: 'idle', PLAYING: 'playing', PAUSED: 'paused', COMPLETED: 'completed' };

  let state = STATE.IDLE;
  let workflow = null;        // current workflow definition
  let currentStep = 0;        // index of active step
  let timerId = null;         // setTimeout id for current step
  let stepStartTime = 0;      // timestamp when current step started
  let stepRemaining = 0;      // ms remaining on paused step
  let onCompleteCb = null;    // completion callback
  let containerEl = null;     // DOM container for controls + summary

  /* --- Default workflow (customer service agent) --- */
  const DEFAULT_WORKFLOW = {
    id: 'customer-service',
    title: 'Customer Service Agent Workflow',
    steps: [
      { service: 'runtime',      label: 'Agent receives customer request',       duration: 1500 },
      { service: 'identity',     label: 'Verify user identity and permissions',  duration: 1000 },
      { service: 'memory',       label: 'Load conversation history and context', duration: 1200 },
      { service: 'gateway',      label: 'Call CRM tool via Gateway',             duration: 1500 },
      { service: 'runtime',      label: 'Generate personalized response',        duration: 1000 },
      { service: 'observability', label: 'Log trace and metrics',                duration: 800  },
    ],
  };

  /* --- DOM rendering --- */
  function renderControls() {
    if (!containerEl) return;
    containerEl.innerHTML = '';

    // Title
    const title = document.createElement('h3');
    title.className = 'workflow-title';
    title.textContent = workflow ? workflow.title : 'Workflow Animation';
    containerEl.appendChild(title);

    // Steps list
    const stepsList = document.createElement('div');
    stepsList.className = 'workflow-steps';
    if (workflow && workflow.steps) {
      workflow.steps.forEach((step, i) => {
        const stepEl = document.createElement('div');
        stepEl.className = 'workflow-step';
        stepEl.dataset.index = i;
        if (state === STATE.PLAYING && i === currentStep) stepEl.classList.add('active');
        if (state === STATE.PAUSED && i === currentStep) stepEl.classList.add('paused');
        if ((state === STATE.PLAYING || state === STATE.PAUSED || state === STATE.COMPLETED) && i < currentStep) {
          stepEl.classList.add('completed');
        }
        if (state === STATE.COMPLETED) stepEl.classList.add('completed');

        const indicator = document.createElement('span');
        indicator.className = 'step-indicator';
        indicator.textContent = i < currentStep || state === STATE.COMPLETED ? '✓' : (i + 1);

        const label = document.createElement('span');
        label.className = 'step-label';
        label.textContent = step.label;

        const svcBadge = document.createElement('span');
        svcBadge.className = 'step-service-badge';
        svcBadge.textContent = step.service;

        stepEl.appendChild(indicator);
        stepEl.appendChild(label);
        stepEl.appendChild(svcBadge);
        stepsList.appendChild(stepEl);
      });
    }
    containerEl.appendChild(stepsList);

    // Controls bar
    const controls = document.createElement('div');
    controls.className = 'workflow-controls';

    const playPauseBtn = document.createElement('button');
    playPauseBtn.className = 'workflow-btn workflow-btn-play';
    if (state === STATE.PLAYING) {
      playPauseBtn.textContent = '⏸ Pause';
      playPauseBtn.addEventListener('click', pause);
    } else if (state === STATE.COMPLETED) {
      playPauseBtn.textContent = '▶ Play';
      playPauseBtn.disabled = true;
    } else {
      playPauseBtn.textContent = '▶ Play';
      playPauseBtn.addEventListener('click', play);
    }

    const resetBtn = document.createElement('button');
    resetBtn.className = 'workflow-btn workflow-btn-reset';
    resetBtn.textContent = '↺ Reset';
    resetBtn.addEventListener('click', reset);

    controls.appendChild(playPauseBtn);
    controls.appendChild(resetBtn);
    containerEl.appendChild(controls);

    // Completion summary
    if (state === STATE.COMPLETED) {
      renderSummary();
    }
  }

  function renderSummary() {
    if (!containerEl || !workflow) return;
    const summary = document.createElement('div');
    summary.className = 'workflow-summary';

    const heading = document.createElement('h4');
    heading.textContent = 'Workflow Complete';
    summary.appendChild(heading);

    const list = document.createElement('ul');
    workflow.steps.forEach((step, i) => {
      const li = document.createElement('li');
      li.textContent = `Step ${i + 1}: ${step.label} (${step.service})`;
      list.appendChild(li);
    });
    summary.appendChild(list);
    containerEl.appendChild(summary);
  }

  /* --- Service highlighting (delegates to ArchitectureDiagram if available) --- */
  function highlightService(serviceId) {
    // Update step UI
    updateStepHighlight();
    // Dispatch custom event for external listeners (e.g. architecture diagram)
    if (typeof document !== 'undefined') {
      document.dispatchEvent(new CustomEvent('workflow:highlight', { detail: { serviceId } }));
    }
  }

  function clearHighlight() {
    if (typeof document !== 'undefined') {
      document.dispatchEvent(new CustomEvent('workflow:clearHighlight'));
    }
  }

  function updateStepHighlight() {
    if (!containerEl) return;
    const stepEls = containerEl.querySelectorAll('.workflow-step');
    stepEls.forEach((el, i) => {
      el.classList.remove('active', 'paused', 'completed');
      if (i < currentStep) el.classList.add('completed');
      if (i === currentStep && state === STATE.PLAYING) el.classList.add('active');
      if (i === currentStep && state === STATE.PAUSED) el.classList.add('paused');
      if (state === STATE.COMPLETED) el.classList.add('completed');

      // Update indicator
      const ind = el.querySelector('.step-indicator');
      if (ind) ind.textContent = (i < currentStep || state === STATE.COMPLETED) ? '✓' : (i + 1);
    });
  }

  /* --- Step execution --- */
  function runStep() {
    if (!workflow || !workflow.steps || currentStep >= workflow.steps.length) {
      complete();
      return;
    }

    const step = workflow.steps[currentStep];
    const duration = stepRemaining > 0 ? stepRemaining : step.duration;
    stepRemaining = 0;
    stepStartTime = Date.now();

    highlightService(step.service);

    timerId = setTimeout(() => {
      timerId = null;
      currentStep++;
      if (currentStep >= workflow.steps.length) {
        complete();
      } else {
        runStep();
      }
    }, duration);
  }

  function complete() {
    state = STATE.COMPLETED;
    currentStep = workflow ? workflow.steps.length : 0;
    clearHighlight();
    renderControls();
    if (onCompleteCb) onCompleteCb();
  }

  /* --- Public API --- */
  function load(wf) {
    reset();
    workflow = wf || DEFAULT_WORKFLOW;
    renderControls();
  }

  function play() {
    if (state === STATE.PLAYING) return; // no-op if already playing
    if (!workflow) workflow = DEFAULT_WORKFLOW;

    if (state === STATE.COMPLETED) return; // must reset first

    state = STATE.PLAYING;
    renderControls();
    runStep();
  }

  function pause() {
    if (state !== STATE.PLAYING) return; // no-op if not playing

    // Calculate remaining time for current step
    if (timerId !== null) {
      const elapsed = Date.now() - stepStartTime;
      const step = workflow.steps[currentStep];
      stepRemaining = Math.max(0, step.duration - elapsed);
      clearTimeout(timerId);
      timerId = null;
    }

    state = STATE.PAUSED;
    updateStepHighlight();
    renderControls();
  }

  function reset() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    state = STATE.IDLE;
    currentStep = 0;
    stepRemaining = 0;
    stepStartTime = 0;
    clearHighlight();
    renderControls();
  }

  function isPlaying() {
    return state === STATE.PLAYING;
  }

  function onComplete(callback) {
    onCompleteCb = callback;
  }

  function init(container) {
    containerEl = container;
    if (!workflow) workflow = DEFAULT_WORKFLOW;
    renderControls();
  }

  /* --- Getters for testing --- */
  function getState() { return state; }
  function getCurrentStep() { return currentStep; }
  function getWorkflow() { return workflow; }

  return {
    init,
    load,
    play,
    pause,
    reset,
    isPlaying,
    onComplete,
    getState,
    getCurrentStep,
    getWorkflow,
    DEFAULT_WORKFLOW,
  };
})();

/* --- Exports for Node.js / test environments --- */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { WorkflowAnimator };
}
