// Hash navigation works both on a local computer and GitHub Pages.
const home = document.getElementById('home');
const anchors = ['home', 'work', 'about'];
function showPage() {
  const id = location.hash.slice(1) || 'home';
  const candidate = document.getElementById(id);
  const page = anchors.includes(id) ? home : (candidate?.classList.contains('page') ? candidate : home);
  document.body.classList.toggle('is-home', page === home);
  document.querySelectorAll('.page').forEach(section => section.classList.toggle('active', section === page));
  if (page === home && ['work','about'].includes(id)) {
    requestAnimationFrame(() => document.getElementById(id).scrollIntoView({behavior:'smooth'}));
  } else {
    window.scrollTo({top:0,behavior:'instant'});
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
  playButton.querySelector('span').textContent = paused ? '▶' : 'Ⅱ';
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
new IntersectionObserver(entries=>{
  visible=entries[0].isIntersecting;
  schedule();
},{threshold:.12}).observe(carousel);
document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',e=>{paused=e.matches;updatePlayButton();schedule();});
selectSlide(0);updatePlayButton();schedule();

// Entering photos dissolve gently into place on spatial and furniture project pages.
if ('IntersectionObserver' in window) {
  const revealPhotos = [...document.querySelectorAll('#orot .orot-photo, #yeoundang .yeon-photo, #furniture .image-frame, .object-detail .detail-figure')];
  const photoObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');
        photoObserver.unobserve(entry.target);
      }
    });
  }, {threshold: .12, rootMargin: '0px 0px -24px 0px'});
  function resetPhotoReveals() {
    revealPhotos.forEach(photo => {
      photoObserver.unobserve(photo);
      photo.classList.remove('is-revealed');
      photo.classList.toggle('reveal-ready', !reduced.matches);
      if (!reduced.matches) photoObserver.observe(photo);
    });
  }
  resetPhotoReveals();
  window.addEventListener('hashchange', () => {
    if (['#orot','#yeoundang','#furniture','#hanger-lamp','#light-box','#tv-cabinet'].includes(location.hash)) resetPhotoReveals();
  });
  reduced.addEventListener('change', resetPhotoReveals);
}
