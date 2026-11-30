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
form.addEventListener('submit', event => {
  event.preventDefault();
  form.reset();
  const status = document.querySelector('#form-status');
  status.hidden = false;
  status.textContent = 'הפרטים לא נשלחו. ההמחשה מדגימה מה קורה אחרי פתיחת פנייה.';
  document.querySelector('#claim-story').scrollIntoView({behavior: reduceMotion.matches ? 'instant' : 'smooth'});
  startStory(1);
});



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

function showScene(index) {
  const {title, text, duration} = scenes[index];
  stage.dataset.scene = index;
  theater.style.setProperty('--scene-time', duration + 'ms');
  sceneTitle.textContent = title;
  sceneText.textContent = text;
  stage.classList.remove('scene-active');
  void stage.offsetWidth;
  stage.classList.add('scene-active');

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
