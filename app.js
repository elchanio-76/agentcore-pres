/* PresentationEngine — core navigation and state management */
const PresentationEngine = (function () {
  const state = {
    currentSlide: 0,
    totalSlides: 0,
    isAnimating: false,
  };

  const TRANSITION_MS = 500; // matches CSS --transition-speed

  /* --- DOM refs (resolved on init) --- */
  let containerEl, backBtn, forwardBtn, dotsEl, counterEl;

  /* --- NavigationBar helpers --- */
  const NavigationBar = {
    update() {
      // counter text
      counterEl.textContent = `${state.currentSlide + 1} / ${state.totalSlides}`;

      // boundary buttons
      backBtn.disabled = state.currentSlide === 0;
      forwardBtn.disabled = state.currentSlide === state.totalSlides - 1;

      // dot active state
      const dots = dotsEl.querySelectorAll('.nav-dot');
      dots.forEach((d, i) => d.classList.toggle('active', i === state.currentSlide));
    },

    buildDots() {
      dotsEl.innerHTML = '';
      for (let i = 0; i < state.totalSlides; i++) {
        const dot = document.createElement('button');
        dot.className = 'nav-dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
        dot.addEventListener('click', () => goToSlide(i));
        dotsEl.appendChild(dot);
      }
    },
  };

  /* --- Service detail slide renderer --- */
  function renderServiceDetailSlide(slide) {
    const svcId = slide.serviceId || '';
    const info = (typeof ServiceInfoData !== 'undefined') ? ServiceInfoData[svcId] : null;
    const icon = slide.icon || (info && info.icon) || '';
    const color = slide.color || (info && info.color) || '#FF9900';
    const name = slide.title || (info && info.name) || 'Service';
    const tagline = slide.subtitle || (info && info.tagline) || '';
    const bullets = slide.bullets || (info && info.capabilities) || [];
    const useCaseExample = slide.useCaseExample || (info && info.useCaseExample) || '';

    let html = '';
    html += `<div class="svc-detail-header">`;
    html += `<span class="svc-detail-icon" style="color:${color}">${icon}</span>`;
    html += `<h2 style="color:${color}">${name}</h2>`;
    html += `</div>`;
    html += `<h3>${tagline}</h3>`;

    if (bullets.length) {
      html += '<ul class="slide-bullets svc-detail-bullets">';
      bullets.forEach(b => { html += `<li>${b}</li>`; });
      html += '</ul>';
    }

    // "Learn More" element that reveals use-case example
    if (useCaseExample) {
      html += `<div class="svc-learn-more">`;
      html += `<button class="svc-learn-more-btn" onclick="this.parentElement.classList.toggle('expanded')">Learn More</button>`;
      html += `<div class="svc-learn-more-panel"><p>${useCaseExample}</p></div>`;
      html += `</div>`;
    }

    return html;
  }

  /* --- Slide rendering --- */
  function renderSlides() {
    containerEl.innerHTML = '';
    const slidesData = (typeof SlidesData !== 'undefined') ? SlidesData : [];
    state.totalSlides = slidesData.length || 1;

    if (slidesData.length === 0) {
      // Fallback: create a single placeholder slide
      const div = document.createElement('div');
      div.className = 'slide active';
      div.innerHTML = '<h1>AgentCore Presentation</h1><p>Loading slides…</p>';
      containerEl.appendChild(div);
      state.totalSlides = 1;
      return;
    }

    slidesData.forEach((slide, i) => {
      const div = document.createElement('div');
      div.className = 'slide' + (i === 0 ? ' active' : '');
      div.dataset.index = i;
      div.dataset.type = slide.type || 'content';
      div.dataset.id = slide.id || '';

      // Build inner HTML based on slide type
      let inner = '';

      if (slide.type === 'service-detail') {
        inner = renderServiceDetailSlide(slide);
      } else if (slide.type === 'architecture') {
        if (slide.title) inner += `<h2>${slide.title}</h2>`;
        if (slide.subtitle) inner += `<h3>${slide.subtitle}</h3>`;
        inner += '<div class="arch-container" id="arch-container"></div>';
      } else if (slide.type === 'workflow') {
        if (slide.title) inner += `<h2>${slide.title}</h2>`;
        if (slide.subtitle) inner += `<h3>${slide.subtitle}</h3>`;
        inner += '<div class="workflow-container" id="workflow-container"></div>';
      } else if (slide.type === 'simulation') {
        if (slide.title) inner += `<h2>${slide.title}</h2>`;
        if (slide.subtitle) inner += `<h3>${slide.subtitle}</h3>`;
        inner += '<div class="sim-container" id="sim-container"></div>';
      } else {
        if (slide.title) inner += `<h2>${slide.title}</h2>`;
        if (slide.subtitle) inner += `<h3>${slide.subtitle}</h3>`;
        if (slide.content) inner += slide.content;
        if (slide.bullets && slide.bullets.length) {
          inner += '<ul class="slide-bullets">' +
            slide.bullets.map(b => `<li>${b}</li>`).join('') +
            '</ul>';
        }
      }
      div.innerHTML = inner;
      containerEl.appendChild(div);
    });
  }

  /* --- Activate sub-modules for special slide types --- */
  const activatedSlides = {};
  function activateSlideModule(index) {
    const slides = containerEl.querySelectorAll('.slide');
    const slideEl = slides[index];
    if (!slideEl) return;
    const type = slideEl.dataset.type;

    if (type === 'architecture' && !activatedSlides[index]) {
      const archContainer = slideEl.querySelector('.arch-container');
      if (archContainer && typeof ArchitectureDiagram !== 'undefined') {
        ArchitectureDiagram.init(archContainer);
        activatedSlides[index] = true;
      }
    }

    if (type === 'workflow' && !activatedSlides[index]) {
      const wfContainer = slideEl.querySelector('.workflow-container');
      if (wfContainer && typeof WorkflowAnimator !== 'undefined') {
        WorkflowAnimator.init(wfContainer);
        activatedSlides[index] = true;
      }
    }

    if (type === 'simulation' && !activatedSlides[index]) {
      const simContainer = slideEl.querySelector('.sim-container');
      if (simContainer && typeof SimulationPanel !== 'undefined') {
        SimulationPanel.init(simContainer);
        activatedSlides[index] = true;
      }
    }
  }

  /* --- Re-trigger CSS animations on slide entrance --- */
  function retriggerAnimations(slideEl) {
    // Animated bullet points
    const bullets = slideEl.querySelectorAll('.slide-bullets li, .svc-detail-bullets li');
    bullets.forEach(li => {
      li.style.animation = 'none';
      void li.offsetWidth; // force reflow
      li.style.animation = '';
    });
    // Animated icons
    const icons = slideEl.querySelectorAll('.svc-detail-icon');
    icons.forEach(el => {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
  }

  /* --- Transition logic --- */
  function transitionTo(targetIndex) {
    if (state.isAnimating) return;
    if (targetIndex < 0 || targetIndex >= state.totalSlides) return;
    if (targetIndex === state.currentSlide) return;

    state.isAnimating = true;
    const slides = containerEl.querySelectorAll('.slide');
    const fromSlide = slides[state.currentSlide];
    const toSlide = slides[targetIndex];
    const direction = targetIndex > state.currentSlide ? 'left' : 'right';

    // Position incoming slide off-screen on the correct side
    toSlide.style.transition = 'none';
    toSlide.classList.remove('active', 'exit-left', 'exit-right');
    toSlide.style.transform = direction === 'left' ? 'translateX(100%)' : 'translateX(-100%)';
    toSlide.style.opacity = '0';

    // Force reflow so the positioning takes effect before animating
    void toSlide.offsetWidth;

    // Re-enable transitions and clear inline overrides so .active CSS takes effect
    toSlide.style.transition = '';
    toSlide.style.transform = '';
    toSlide.style.opacity = '';

    // Animate out current slide
    fromSlide.classList.remove('active');
    fromSlide.classList.add(direction === 'left' ? 'exit-left' : 'exit-right');

    // Animate in target slide
    toSlide.classList.add('active');

    // Re-trigger entrance animations on the incoming slide
    retriggerAnimations(toSlide);

    state.currentSlide = targetIndex;
    NavigationBar.update();

    // Initialize sub-modules for special slide types
    activateSlideModule(targetIndex);

    setTimeout(() => {
      // Clean up exit classes from the previous slide
      fromSlide.classList.remove('exit-left', 'exit-right');
      state.isAnimating = false;
    }, TRANSITION_MS);
  }

  /* --- Public API --- */
  function goToSlide(index) { transitionTo(index); }
  function nextSlide() { transitionTo(state.currentSlide + 1); }
  function prevSlide() { transitionTo(state.currentSlide - 1); }
  function getCurrentSlide() { return state.currentSlide; }
  function getTotalSlides() { return state.totalSlides; }

  function init() {
    containerEl = document.getElementById('slides-container');
    backBtn     = document.getElementById('nav-back');
    forwardBtn  = document.getElementById('nav-forward');
    dotsEl      = document.getElementById('nav-dots');
    counterEl   = document.getElementById('slide-counter');

    renderSlides();
    NavigationBar.buildDots();
    NavigationBar.update();

    // Activate module for the initial slide (e.g. if first slide is interactive)
    activateSlideModule(0);

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') nextSlide();
      else if (e.key === 'ArrowLeft') prevSlide();
    });

    // Button navigation
    backBtn.addEventListener('click', prevSlide);
    forwardBtn.addEventListener('click', nextSlide);
  }

  // Auto-init when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose for testing and other modules
  return { init, goToSlide, nextSlide, prevSlide, getCurrentSlide, getTotalSlides };
})();

// Make available globally
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PresentationEngine };
}
