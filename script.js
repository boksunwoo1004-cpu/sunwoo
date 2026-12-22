// Hash navigation works both on a local computer and GitHub Pages.
const home = document.getElementById('home');
const anchors = ['home', 'work', 'selected-works', 'about'];
let navigationVersion = 0;
let navigationInitialized = false;
function showPage() {
  const hash = location.hash.slice(1) || 'home';
  const id = hash === 'tv-cabinet' ? 'practical-project' : hash;
  const candidate = document.getElementById(id);
  const page = anchors.includes(id) ? home : (candidate?.classList.contains('page') ? candidate : home);
  const wasHome = home.classList.contains('active');
  const version = ++navigationVersion;
  const allowMotion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transitionPage = navigationInitialized && !page.classList.contains('active') && allowMotion;
  navigationInitialized = true;
  function applyPage() {
    if (version !== navigationVersion) return;
    document.body.classList.toggle('is-home', page === home);
    document.querySelectorAll('.page').forEach(section => section.classList.toggle('active', section === page));
    document.dispatchEvent(new CustomEvent('portfolio:page-prepared', {detail: page}));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (version !== navigationVersion) return;
      const target = page === home && ['work','selected-works','about'].includes(id)
        ? (id === 'about' ? document.querySelector('#about .profile-portrait') : document.getElementById(id))
        : null;
      if (target && wasHome && allowMotion && !transitionPage) {
        target.scrollIntoView({behavior:'smooth', block:'start'});
      } else {
        const root = document.documentElement;
        const previous = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        if (target) target.scrollIntoView({behavior:'auto', block:'start'});
        else window.scrollTo({top:0,behavior:'auto'});
        root.style.scrollBehavior = previous;
      }
      document.dispatchEvent(new CustomEvent('portfolio:page-ready', {detail: page}));
      // The destination is aligned while hidden, then gently becomes visible.
      requestAnimationFrame(() => {
        if (version === navigationVersion) document.body.classList.remove('route-fading');
      });
    }));
  }
  if (transitionPage) {
    document.body.classList.add('route-fading');
    setTimeout(applyPage, 170);
  } else {
    document.body.classList.remove('route-fading');
    applyPage();
  }
}
window.addEventListener('hashchange', showPage);
showPage();

// The carousel uses a dissolve instead of horizontal motion.
const carousel = document.querySelector('.carousel');
const slides = [...carousel.querySelectorAll('.scene')];
const copies = [...carousel.querySelectorAll('.slide-copy')];
const dots = [...carousel.querySelectorAll('.dot')];
const dotRow = carousel.querySelector('.slide-dots');
const playButton = carousel.querySelector('.autoplay');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const holdTime = 7500;
let current = 0;
let paused = reduced.matches;
let timer = null;
let visible = true;
function selectSlide(index) {
  current = (index + slides.length) % slides.length;
  slides.forEach((slide,i)=>slide.classList.toggle('is-active',i===current));
  copies.forEach((copy,i)=>{
    const active = i===current;
    copy.classList.toggle('is-active',active);
    copy.inert = !active;
    if(active) copy.removeAttribute('aria-hidden');
    else copy.setAttribute('aria-hidden','true');
  });
  dots.forEach((dot,i)=>{
    dot.classList.toggle('is-active',i===current);
    dot.setAttribute('aria-current',i===current?'true':'false');
  });
  dotRow.style.setProperty('--slide-index',current);
}
function updatePlayButton(){
  playButton.classList.toggle('is-paused', paused);
  playButton.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');
  playButton.title = paused?'Play slideshow':'Pause slideshow';
}
function schedule(){
  clearTimeout(timer);
  if(!paused && visible && !document.hidden){
    timer = setTimeout(()=>{selectSlide(current+1);schedule();},holdTime);
  }
}
dots.forEach((dot,i)=>dot.addEventListener('click',()=>{selectSlide(i);schedule();}));
carousel.querySelector('.slide-prev').addEventListener('click',()=>{selectSlide(current-1);schedule();});
carousel.querySelector('.slide-next').addEventListener('click',()=>{selectSlide(current+1);schedule();});

playButton.addEventListener('click',()=>{paused=!paused;updatePlayButton();schedule();});
carousel.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();selectSlide(current+(e.key==='ArrowRight'?1:-1));schedule();
  }
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    schedule();
  },{threshold:.12}).observe(carousel);
}
document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',e=>{paused=e.matches;updatePlayButton();schedule();});
selectSlide(0);updatePlayButton();schedule();

// Every image in a project detail reveals consistently, including the material study.
if ('IntersectionObserver' in window) {
  let photoObserver = null;
  let preparedPhotos = [];
  let revealGeneration = 0;
  const photoSelector = 'figure, .image-frame';
  function preparePhotoReveals(page) {
    ++revealGeneration;
    photoObserver?.disconnect();
    photoObserver = null;
    preparedPhotos = page?.classList.contains('detail')
      ? [...page.querySelectorAll(photoSelector)].filter(item => item.querySelector('img'))
      : [];
    preparedPhotos.forEach(photo => {
      photo.classList.remove('photo-visible');
      photo.classList.toggle('photo-await', !reduced.matches);
    });
  }
  function observePreparedPhotos() {
    if (reduced.matches || !preparedPhotos.length) return;
    const generation = revealGeneration;
    photoObserver?.disconnect();
    photoObserver = new IntersectionObserver((entries) => {
      if (generation !== revealGeneration) return;
      entries.forEach(entry => {
        if (!entry.isIntersecting || entry.intersectionRatio < .18) return;
        entry.target.classList.add('photo-visible');
        photoObserver.unobserve(entry.target);
      });
    }, {threshold: .18, rootMargin: '0px 0px -12px 0px'});
    preparedPhotos.forEach(photo => photoObserver.observe(photo));
  }
  document.addEventListener('portfolio:page-prepared', event => preparePhotoReveals(event.detail));
  document.addEventListener('portfolio:page-ready', observePreparedPhotos);
  reduced.addEventListener('change', () => {
    preparePhotoReveals(document.querySelector('.page.active'));
    observePreparedPhotos();
  });
  preparePhotoReveals(document.querySelector('.page.active'));
}
