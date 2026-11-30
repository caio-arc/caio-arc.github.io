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
const playStory = theater.querySelector('.story-play');
const sceneButtons = [...theater.querySelectorAll('.story-steps button')];
const sceneTitle = theater.querySelector('#story-scene-title');
const sceneText = theater.querySelector('#story-scene-text');
const scenes = [
  ['הרכב נפגע', 'מתעדים את מה שקרה ופונים ל־LDY.'],
  ['דנה וצוות LDY פותחים תיק', 'הצוות בודק מה נדרש ומרכז את פרטי האירוע והמסמכים.'],
  ['LDY בקשר ישיר עם הביטוח', 'הצוות מנהל את הפנייה מול חברת הביטוח ומעדכן אתכם לאורך הטיפול.'],
  ['כשהתביעה מאושרת, התשלום מועבר', 'צוות LDY מלווה אתכם גם בשלב קבלת התשלום לחשבון.']
];
const sceneDurations = [1540, 1550, 1670, 1980];
const speedControl = theater.querySelector('.story-speed select');
const progressSegments = [...theater.querySelectorAll('.story-progress i')];
let storySpeed = 1;
let scene = 0;
let storyTimer;
let storyPlaying = false;
let storyStarted = false;

function showScene(index) {
  scene = index;
  stage.dataset.scene = index;
  theater.style.setProperty('--scene-time', `${sceneDurations[index] / storySpeed}ms`);
  stage.style.setProperty('--speed-scale', 1 / storySpeed);
  progressSegments.forEach((segment, i) => {
    segment.className = i < index ? 'done' : i === index ? 'now' : '';
  });
  stage.classList.remove('scene-active');
  theater.classList.remove('story-running');
  // Replaying the first scene also restarts the movement of the cars.
  void stage.offsetWidth;
  stage.classList.add('scene-active');
  if (storyPlaying) theater.classList.add('story-running');
  sceneTitle.textContent = scenes[index][0];
  sceneText.textContent = scenes[index][1];
  sceneButtons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
}

function stopStory(label = 'נגנו שוב') {
  clearTimeout(storyTimer);
  storyPlaying = false;
  theater.classList.remove('story-running');
  playStory.textContent = label;
}

function scheduleScene() {
  storyTimer = setTimeout(() => {
    if (scene === scenes.length - 1) {
      progressSegments[scene].className = 'done';
      stopStory();
      return;
    }
    showScene(scene + 1);
    scheduleScene();
  }, sceneDurations[scene] / storySpeed);
}

function startStory(index) {
  storyStarted = true;
  stopStory();
  storyPlaying = true;
  showScene(index);
  playStory.textContent = 'עצרו את ההמחשה';
  scheduleScene();
}

playStory.addEventListener('click', () => {
  if (storyPlaying) {
    stopStory('נגנו שוב');
    stage.classList.remove('scene-active');
    return;
  }
  startStory(0);
});

sceneButtons.forEach((button, index) => button.addEventListener('click', () => {
  storyStarted = true;
  stopStory();
  showScene(index);
}));


document.querySelector('.story-jump').addEventListener('click', () => startStory(0));

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const storyInView = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    storyInView.disconnect();
    if (!storyStarted) startStory(0);
  }, {threshold:.34});
  storyInView.observe(stage);
}


speedControl.addEventListener('change', () => {
  storySpeed = Number(speedControl.value);
  if (storyPlaying) startStory(scene);
  else stage.style.setProperty('--speed-scale', 1 / storySpeed);
});
