import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import type { PointerEvent } from 'react';
import { Sculpture } from './sculpture';
import './style.css';

const services = [
  { id: '01', type: 'WEB', title: 'Разработка сайтов', description: 'Корпоративные сайты, лендинги и интернет-магазины.', icon: 'web' },
  { id: '02', type: 'APPS', title: 'Веб-приложения', description: 'Личные кабинеты, порталы и сервисы для бизнес-процессов.', icon: 'app' },
  { id: '03', type: 'DESIGN', title: 'Цифровой дизайн', description: 'Интерфейсы, визуальный стиль и дизайн-системы.', icon: 'design' },
] as const;

// Center lines traced from the transparent 968 × 548 logo on start-set.ru.
const wordmark = [
  'M146 79H17V530H146', 'M0 17H403', 'M192 17V548',
  'M254 547V79H385V547', 'M254 305H385',
  'M448 547V17H575V154H448', 'M494 216H592', 'M543 216V547',
  'M802 529H637V17H968', 'M850 17V547', 'M802 79H699V467H802', 'M699 305H804',
];

function Brand() {
  return <span className="brand" role="img" aria-label="Start Set">
    <svg viewBox="0 0 968 548" width="79" height="45" fill="none" strokeWidth="34" strokeLinejoin="round" aria-hidden="true">
      <g stroke="#7e8498" strokeWidth="42" opacity=".55">{wordmark.map(d => <path d={d} key={d} />)}</g>
      <g className="brand-base" stroke="#fff">{wordmark.map(d => <path d={d} key={d} />)}</g>
      <g className="brand-ink" stroke="#000">{wordmark.map(d => <path d={d} pathLength="1" key={d} />)}</g>
    </svg>
  </span>;
}

function ServiceIcon({ name }: { name: typeof services[number]['icon'] }) {
  return <svg className="service-icon" width="29" height="29" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" aria-hidden="true">
    {name === 'web' && <><rect x="4" y="5" width="24" height="22" rx="2"/><path d="M4 12h24m-13 5-3 3 3 3m2-6 3 3-3 3M8 8.5h1m2 0h1"/></>}
    {name === 'app' && <><path d="m16 4 12 6.5-12 6.6L4 10.5 16 4ZM4 16l12 6.5L28 16M4 21.5l12 6.5 12-6.5"/><path d="M16 8.5v4M14 10.5h4"/></>}
    {name === 'design' && <><path d="M16 3v26M3 16h26M16 6l10 10-10 10L6 16 16 6Z"/><circle cx="16" cy="16" r="4" fill="#17191f"/></>}
  </svg>;
}

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionKey = 'start-set:motion';
type MotionChoice = 'on' | 'off';

function readMotionChoice(): MotionChoice | null {
  try {
    const saved = localStorage.getItem(motionKey);
    return saved === 'on' || saved === 'off' ? saved : null;
  } catch {
    return null;
  }
}

function trackCard(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return;
  const card = event.currentTarget;
  const { left, top, width, height } = card.getBoundingClientRect();
  const position = (offset: number, length: number) => Math.min(1, Math.max(0, offset / length));
  const x = position(event.clientX - left, width);
  const y = position(event.clientY - top, height);
  // Positive Y rotation pushes the right edge away; negative X does the same for the bottom.
  card.style.setProperty('--tilt-x', `${(.5 - y) * 18}deg`);
  card.style.setProperty('--tilt-y', `${(x - .5) * 22}deg`);
  card.style.setProperty('--light-x', `${x * 100}%`);
  card.style.setProperty('--light-y', `${y * 100}%`);
  card.dataset.tilt = 'on';
}

function resetCard(event: PointerEvent<HTMLElement>) {
  const card = event.currentTarget;
  delete card.dataset.tilt;
  card.style.removeProperty('--tilt-x');
  card.style.removeProperty('--tilt-y');
}

function App() {
  const [choice, setChoice] = useState(readMotionChoice);
  const [reduced, setReduced] = useState(() => motionPreference.matches);
  useEffect(() => {
    const sync = () => setReduced(motionPreference.matches);
    motionPreference.addEventListener('change', sync);
    sync();
    return () => motionPreference.removeEventListener('change', sync);
  }, []);
  const animate = choice === null ? !reduced : choice === 'on';
  function toggleMotion() {
    const next = animate ? 'off' : 'on';
    setChoice(next);
    try { localStorage.setItem(motionKey, next); } catch { /* The toggle still works for this visit. */ }
  }
  return <div className="site shell" data-motion={animate ? 'on' : 'off'}>
    <header className="topbar">
      <Brand />
      <div className="top-controls">
        <span className="top-note mono"><span className="cross">+</span> СТУДИЯ ВЕБ-РАЗРАБОТКИ</span>
        <button type="button" className="motion-toggle" role="switch" aria-checked={animate} onClick={toggleMotion}>Анимации</button>
      </div>
      <a className="phone" href="tel:+79091729652">+7 909 172-96-52</a>
    </header>
    <main>
      <section className="hero" aria-labelledby="headline">
        <div className="hero-copy">
          <p className="eyebrow mono"><span></span> ПРОЕКТИРУЕМ И РАЗРАБАТЫВАЕМ</p>
          <h1 id="headline"><span>Цифровые</span><span>решения<span className="period">.</span></span></h1>
          <p className="intro">Создаём сайты, веб-приложения и дизайн, которые помогают бизнесу решать конкретные задачи.</p>
          <div className="since mono"><span className="since-line"></span> РАБОТАЕМ С 2018 ГОДА</div>
        </div>
        <figure className="plate" aria-hidden="true">
          <div className="plate-meta mono"><span><i></i> START SET / 3D</span><span>FIG. 01</span></div>
          <svg className="guides" viewBox="0 0 560 435" preserveAspectRatio="xMidYMid slice" fill="none">
            <path d="M280 49v337M72 217.5h416" stroke="#899efe" strokeOpacity=".25" strokeDasharray="3 6" />
            <circle cx="280" cy="218" r="144" stroke="#8298f2" strokeOpacity=".24" />
            <circle cx="280" cy="218" r="124" stroke="#8298f2" strokeOpacity=".18" strokeDasharray="2 5" />
            <path d="M276 74h8m-4-4v8M276 362h8m-4-4v8M132 218h8m-4-4v8M420 218h8m-4-4v8" stroke="#a4b5ff" strokeOpacity=".55" />
          </svg>
          <Sculpture animate={animate} />
          <div className="plate-meta plate-bottom mono"><span>ПРОСТРАНСТВЕННЫЙ УЗЕЛ</span><span className="meter"><i></i><i></i><i></i><i></i><i></i></span></div>
          <i className="corner tl"></i><i className="corner tr"></i><i className="corner bl"></i><i className="corner br"></i>
        </figure>
      </section>
      <section className="services" aria-labelledby="services">
        <div className="section-head"><div><p className="mono section-index">01 / НАПРАВЛЕНИЯ</p><h2 id="services">Что мы делаем</h2></div><p className="mono section-note">ТРИ НАПРАВЛЕНИЯ СТУДИИ <span className="cross">+</span></p></div>
        <div className="cards">
          {services.map(service => <article className="card" key={service.id} onPointerMove={animate ? trackCard : undefined} onPointerLeave={resetCard} onPointerCancel={resetCard}>
            <div className="card-face">
              <div className="card-top"><ServiceIcon name={service.icon} /><span className="mono card-index">{service.id} / {service.type}</span></div>
              <h3>{service.title}</h3><p>{service.description}</p>
            </div>
          </article>)}
        </div>
      </section>
    </main>
    <footer className="footer"><Brand /><span className="mono footer-domain">START-SET.RU</span><a className="phone" href="tel:+79091729652">+7 909 172-96-52</a></footer>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
