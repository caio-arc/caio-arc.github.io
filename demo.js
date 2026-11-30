const controls = [...document.querySelectorAll('.case-controls button')];
const sheets = [...document.querySelectorAll('.case-sheet')];
const slots = ['current', 'next', 'last'];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeSheet = 0;
let animation;

controls.forEach((button, selected) => {
  button.addEventListener('click', () => {
    if (selected === activeSheet) return;
    animation?.cancel();
    const direction = selected > activeSheet ? 1 : -1;
    activeSheet = selected;
    sheets.forEach((sheet, index) => {
      const slot = (index - selected + sheets.length) % sheets.length;
      sheet.classList.remove(...slots);
      sheet.classList.add(slots[slot]);
      sheet.inert = slot !== 0;
      sheet.setAttribute('aria-hidden', slot !== 0);
      controls[index].setAttribute('aria-pressed', slot === 0);
    });
    if (!reduceMotion.matches) {
      animation = sheets[selected].animate([
        {transform: `translateX(${direction * 13}%) translateY(8%) rotateY(${direction * 28}deg) rotateZ(${direction * 7}deg)`, opacity: .5},
        {transform: 'translateX(0) translateY(-5%) rotateY(0) rotateZ(0)', opacity: 1, offset: .73},
        {transform: 'translateX(0) translateY(0) rotateY(0) rotateZ(0)', opacity: 1}
      ], {duration: 780, easing: 'cubic-bezier(.18,.74,.28,1)'});
    }
  });
});
const form = document.querySelector('#claim-form');
const claimPanels = [...form.querySelectorAll('.claim-step')];
const claimSteps = [...document.querySelectorAll('.claim-steps li')];
const nextClaim = form.querySelector('.claim-next');
const backClaim = form.querySelector('.claim-back');
const nextLabels = ['המשך לפרטי האירוע', 'המשך למסמכים ולרכב', 'המשך לייפוי כוח'];
let claimStep = 0;

function connectConditional(triggerId, detailId, showWhen) {
  const select = document.getElementById(triggerId);
  const detail = document.getElementById(detailId);
  const control = detail.querySelector('input, select');
  function update() {
    const show = select.value === showWhen;
    detail.hidden = !show;
    control.disabled = !show;
    if (!show) control.value = '';
  }
  select.addEventListener('change', update);
  update();
}

connectConditional('insurance-status', 'insurer-detail', 'insured');
connectConditional('repair-status', 'report-detail', 'yes');

form.querySelectorAll('[data-limit]').forEach(input => {
  input.addEventListener('change', () => {
    const limit = Number(input.dataset.limit);
    input.setCustomValidity(input.files.length > limit ? 'יש לבחור עד ' + limit + ' קבצים.' : '');
    if (!input.validity.valid) input.reportValidity();
  });
});

function showClaimStep(index, moveFocus = true) {
  claimStep = index;
  claimPanels.forEach((panel, i) => {
    const active = i === index;
    panel.hidden = !active;
    panel.disabled = !active;
  });
  claimSteps.forEach((step, i) => {
    step.classList.toggle('complete', i < index);
    if (i === index) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  nextClaim.textContent = nextLabels[index];
  backClaim.hidden = index === 0;
  if (!moveFocus) return;
  const heading = claimPanels[index].querySelector('legend');
  heading.focus({preventScroll:true});
  document.querySelector('.claim-panel').scrollIntoView({
    block: 'start',
    behavior: reduceMotion.matches ? 'instant' : 'smooth'
  });
}

function advanceClaim() {
  for (const control of claimPanels[claimStep].querySelectorAll('input, select, textarea')) {
    if (!control.reportValidity()) return;
  }
  if (claimStep < claimPanels.length - 1) showClaimStep(claimStep + 1);
  else {
    form.reset();
    document.querySelector('#insurance-status').dispatchEvent(new Event('change'));
    document.querySelector('#repair-status').dispatchEvent(new Event('change'));
    showClaimStep(0, false);
    location.assign('power-of-attorney.html');
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  advanceClaim();
});
nextClaim.addEventListener('click', advanceClaim);
backClaim.addEventListener('click', () => showClaimStep(claimStep - 1));
const track = document.querySelector('#review-track');
const reviewCards = [...track.querySelectorAll('.review-glass')];
const reviewTools = document.querySelector('.review-tools');
const previousReview = reviewTools.querySelector('.review-prev');
const nextReview = reviewTools.querySelector('.review-next');
const reviewPosition = reviewTools.querySelector('.review-position');
reviewTools.hidden = false;

function updateReviewControls() {
  const bounds = track.getBoundingClientRect();
  const shown = reviewCards.flatMap((card, index) => {
    const rect = card.getBoundingClientRect();
    return rect.left >= bounds.left - 2 && rect.right <= bounds.right + 2 ? [index + 1] : [];
  });
  if (!shown.length) return;
  const first = shown[0], last = shown.at(-1);
  previousReview.disabled = first === 1;
  nextReview.disabled = last === reviewCards.length;
  reviewPosition.textContent = first === last ? `${first} מתוך ${reviewCards.length}` : `${first}–${last} מתוך ${reviewCards.length}`;
}

function shiftReviews(direction) {
  track.scrollBy({left: -direction * track.clientWidth, behavior: reduceMotion.matches ? 'instant' : 'smooth'});
}
previousReview.addEventListener('click', () => shiftReviews(-1));
nextReview.addEventListener('click', () => shiftReviews(1));
track.addEventListener('scroll', updateReviewControls, {passive:true});
new ResizeObserver(updateReviewControls).observe(track);
updateReviewControls();

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('entered');
      reveal.unobserve(entry.target);
    }
  }, {threshold:.18});
  document.querySelectorAll('.services, .case-demo, .reviews-grid').forEach(section => reveal.observe(section));
}

for (const card of reviewCards) {
  card.addEventListener('pointermove', event => {
    if (reduceMotion.matches || event.pointerType !== 'mouse') return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--shine-x', `${event.clientX - bounds.left}px`);
    card.style.setProperty('--shine-y', `${event.clientY - bounds.top}px`);
  });
}

const theater = document.querySelector('.story-theater');
const stage = theater.querySelector('.story-stage');
const sceneTitle = theater.querySelector('#story-scene-title');
const sceneText = theater.querySelector('#story-scene-text');
const progressSegments = [...theater.querySelectorAll('.story-progress li')];
const scenes = [
  {title: 'מתעדים את הנזק', text: 'שולחים ל־LDY תיאור של מה שקרה ותמונות אם יש.', duration: 1700},
  {title: 'דנה וצוות LDY פותחים תיק', text: 'אנחנו מרכזים את הפרטים והמסמכים לתביעה.', duration: 1900},
  {title: 'אנחנו מדברים ישירות עם הביטוח', text: 'צוות LDY מטפל בפנייה ומעדכן אתכם לאורך הדרך.', duration: 2100},
  {title: 'התשלום התקבל בחשבון', text: 'בתביעה שאושרה, אנחנו מלווים אתכם עד קבלת התשלום.', duration: 1800}
];
let storyTimer;
let storyStarted = false;
let paymentFrame;
const paymentTotal = stage.querySelector('.dossier-amount');
const paymentFormat = new Intl.NumberFormat('en-US');

function animatePayment() {
  if (reduceMotion.matches) return;
  paymentTotal.textContent = '₪0';
  const start = performance.now();
  function draw(now) {
    const progress = Math.min(1, (now - start) / 780);
    const total = Math.round((1 - (1 - progress) ** 3) * 40000);
    paymentTotal.textContent = '₪' + paymentFormat.format(total);
    if (progress < 1) paymentFrame = requestAnimationFrame(draw);
  }
  paymentFrame = requestAnimationFrame(draw);
}

function showScene(index) {
  const {title, text, duration} = scenes[index];
  stage.dataset.scene = index;
  theater.style.setProperty('--scene-time', duration + 'ms');
  sceneTitle.textContent = title;
  sceneText.textContent = text;
  stage.classList.remove('scene-active');
  void stage.offsetWidth;
  stage.classList.add('scene-active');

  cancelAnimationFrame(paymentFrame);
  paymentTotal.textContent = '₪40,000';
  if (index === scenes.length - 1) animatePayment();

  progressSegments.forEach((segment, i) => {
    segment.classList.toggle('done', i < index);
    if (i === index) segment.setAttribute('aria-current', 'step');
    else segment.removeAttribute('aria-current');
  });

  storyTimer = setTimeout(() => {
    if (index + 1 < scenes.length) showScene(index + 1);
    else {
      theater.classList.remove('story-running');
      progressSegments[index].classList.add('done');
    }
  }, duration);
}

function startStory(index) {
  storyStarted = true;
  clearTimeout(storyTimer);
  theater.classList.add('story-running');
  showScene(index);
}

if ('IntersectionObserver' in window) {
  const storyInView = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    storyInView.disconnect();
    if (!storyStarted) startStory(0);
  }, {threshold:.28});
  storyInView.observe(stage);
} else {
  startStory(0);
}
