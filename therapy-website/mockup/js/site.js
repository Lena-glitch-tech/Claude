{
  // Mobile menu
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('span').textContent = open ? 'Close' : 'Menu';
    });
  }

  // Breath pacer (Breath & movement page): 4 seconds in, 6 seconds out
  const pacer = document.querySelector('.pacer');
  const pacerBtn = document.getElementById('pacer-btn');
  if (pacer && pacerBtn) {
    const label = pacer.querySelector('.pacer-ring b');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer = null, rounds = 0;
    const stop = () => {
      clearTimeout(timer); timer = null; rounds = 0;
      pacer.classList.remove('in', 'out');
      label.textContent = 'Ready?';
      pacerBtn.textContent = 'Try a one-minute breath';
    };
    const inhale = () => {
      if (rounds >= 6) { label.textContent = 'Well done'; pacer.classList.remove('in', 'out'); pacerBtn.textContent = 'Go again'; timer = null; rounds = 0; return; }
      rounds++;
      pacer.classList.remove('out'); pacer.classList.add('in');
      label.textContent = 'Breathe in';
      timer = setTimeout(exhale, 4000);
    };
    const exhale = () => {
      pacer.classList.remove('in'); pacer.classList.add('out');
      label.textContent = 'And out';
      timer = setTimeout(inhale, 6000);
    };
    pacerBtn.addEventListener('click', () => {
      if (timer) { stop(); return; }
      pacerBtn.textContent = 'Stop';
      if (reduce) { label.textContent = 'In for 4, out for 6'; }
      inhale();
    });
  }

  // Contact form: mockup only, nothing is sent
  const form = document.getElementById('book-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = document.getElementById('form-msg');
      msg.classList.add('show');
      msg.focus();
    });
  }
}
