import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './landing.css';

/* ------------------------------------------------------------------ config */
const IMG = (k: string) => `/landing/${k}`;
const LOGO_URL = 'https://www.becomingwelltoday.com/images/brand/logo-horizontal.png';
const LEGITSCRIPT_URL = 'https://www.legitscript.com/websites/?checker_keywords=becomingwelltoday.com';
const SITE = 'https://www.becomingwelltoday.com';

type Goal = 'weight' | 'hair' | 'wellness';
const INTAKE: Record<Goal, string> = {
  weight: 'https://app.becomingwelltoday.com/apply/weight-loss?step=default-d1',
  hair: 'https://app.becomingwelltoday.com/apply/finasteride?step=hlm-q2',
  wellness: 'https://app.becomingwelltoday.com/apply/peptides?step=pep-p1',
};

interface Product {
  row: 'weight' | 'wellness';
  slug: string;
  img: string;
  name: string;
  gen: string;
  mo: number;
  billed: number;
  intake: Goal;
  badge?: string;
  status: string;
}

const PRODUCTS: Product[] = [
  { row: 'weight', slug: 'semaglutide', img: 'semaglutide.webp', name: 'Semaglutide', gen: 'Weekly injection', mo: 99, billed: 297, intake: 'weight', badge: 'Most popular', status: 'Same price at every dose' },
  { row: 'weight', slug: 'tirzepatide', img: 'tirzepatide.webp', name: 'Tirzepatide', gen: 'Weekly dual-action injection', mo: 160, billed: 480, intake: 'weight', badge: 'Dual action', status: 'Same price at every dose' },
  { row: 'wellness', slug: 'finasteride', img: 'finasteride.webp', name: 'Finasteride', gen: '1 mg daily tablet · hair', mo: 49, billed: 147, intake: 'hair', badge: 'Hair', status: '90-day supply' },
  { row: 'wellness', slug: 'sermorelin', img: 'sermorelin.webp', name: 'Sermorelin', gen: 'Nightly injection', mo: 119, billed: 357, intake: 'wellness', status: 'Ships cold' },
  { row: 'wellness', slug: 'pt-141', img: 'pt141.webp', name: 'PT-141', gen: 'As-needed injection', mo: 149, billed: 447, intake: 'wellness', status: 'Ships cold' },
  { row: 'wellness', slug: 'glutathione', img: 'glutathione.webp', name: 'Glutathione', gen: 'Injection, 3x weekly', mo: 79, billed: 237, intake: 'wellness', status: 'Overnight cold shipping' },
  { row: 'wellness', slug: 'nad-plus', img: 'nad.webp', name: 'NAD+ Standard', gen: 'Injection up to 100 mg, 3x weekly', mo: 139, billed: 417, intake: 'wellness', status: 'Ships cold' },
];

const MARQUEE = [
  'Licensed providers in all 50 states',
  'LegitScript certified',
  'Medication from licensed U.S. pharmacies',
  'One all-in price at every dose',
  'No membership fee',
  'HSA / FSA friendly',
  'Free, discreet shipping',
  'Workout plan, nutrition calculator & community included',
];

const HERO_SLIDES = ['hero1.webp', 'hero2.webp', 'hero3.webp', 'hero4.webp'];

const CONV = [
  { img: 'conv1.webp', tag: 'Step 1', title: 'Start online in about 10 minutes' },
  { img: 'conv2.webp', tag: 'Step 2', title: 'A licensed provider reviews your intake' },
  { img: 'conv3.webp', tag: 'Step 3', title: 'Free, discreet delivery to your door' },
  { img: 'conv4.webp', tag: 'Every day', title: 'Fuel your plan with the nutrition calculator' },
  { img: 'conv5.webp', tag: 'Every week', title: 'Move together with the Community' },
];

const GUIDES = [
  { img: 'g1.webp', cat: 'Nutrition', title: 'Protein on your plan: simple ways to hit your target', mins: '4 min read', path: '/guides/protein-on-your-plan' },
  { img: 'g2.webp', cat: 'Weight care', title: 'Your first month of weight care: what the process looks like', mins: '5 min read', path: '/guides/first-month-of-weight-care' },
  { img: 'g3.webp', cat: 'Movement', title: 'Walking: the easiest habit to start this week', mins: '3 min read', path: '/guides/walking-habit' },
  { img: 'g4.webp', cat: 'Hair', title: "Thinning hair: what's common and when to talk to a provider", mins: '4 min read', path: '/guides/thinning-hair' },
];

const FAQS = [
  { q: 'How does it work?', a: 'Answer a few questions online in about 10 minutes. A licensed provider in your state reviews your intake, usually within 1 to 2 days, and decides whether a prescription is appropriate. Some states require a short video visit. If prescribed, your 3-month supply typically arrives in 3 to 7 business days.' },
  { q: 'Do I need insurance?', a: 'No. Becoming is cash-pay with transparent pricing, and many clients use HSA or FSA funds.' },
  { q: 'How does billing work?', a: "Each plan is billed every 3 months and ships as a 3-month supply. There's no membership fee and no long-term contract. Pause or cancel before your next billing date from your account or by messaging us." },
  { q: "What if a provider says a treatment isn't right for me?", a: "You won't be prescribed it. Your provider may suggest another option, or none. See the refund policy for how charges are handled." },
  { q: 'Are these medications FDA-approved?', a: "Some medications may be compounded. Compounded drugs are not FDA-approved and are not reviewed by the FDA for safety, effectiveness or quality. They are prepared by licensed U.S. pharmacies for the individual patient based on a provider's prescription." },
  { q: 'Who can use Becoming?', a: 'Adults 18 and older in any of the 50 U.S. states.' },
];

const DOSES = ['0.25 mg', '0.5 mg', '1 mg', '1.7 mg', '2.4 mg'];

/* ------------------------------------------------------------------- icons */
const Arrow = ({ left = false }: { left?: boolean }) => (
  <svg className="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    {left ? <path d="M19 12H5M11 6l-6 6 6 6" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
  </svg>
);
const Chevron = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M6 9l6 6 6-6" />
  </svg>
);
const Tick = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
    <path d="M5 12l5 5L20 7" />
  </svg>
);
const IconCheckCircle = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></svg>
);
const IconShield = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6l7-3z" /></svg>
);
const IconCard = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /></svg>
);
const IconPhone = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg>
);
const IconBox = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 7l9-4 9 4v10l-9 4-9-4V7z" /><path d="M3 7l9 4 9-4M12 11v10" /></svg>
);
const Close = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 6l12 12M18 6L6 18" /></svg>
);

/* ------------------------------------------------------------------- logo */
function Logo() {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="word">Becoming</span>;
  return <img src={LOGO_URL} alt="Becoming" onError={() => setFailed(true)} />;
}

/* ------------------------------------------------------------------- quiz */
type StepId = 'goal' | 'unsure' | 'weight1' | 'weight2' | 'age' | 'done' | 'stop';
interface Step { q: string; sub?: string; pct: number; opts: [string, string, string?][] }
const STEPS: Record<Exclude<StepId, 'done' | 'stop'>, Step> = {
  goal: { q: 'What would you like help with?', sub: 'Pick one to start. You can explore other treatments later.', pct: 20, opts: [['weight', 'Weight care', 'Provider-guided GLP-1 care'], ['hair', 'Hair', 'A daily prescription for thinning hair'], ['wellness', 'Daily wellness', 'Provider-reviewed wellness treatments'], ['unsure', "I'm not sure yet", "We'll help you find a starting point"]] },
  unsure: { q: 'Which of these sounds most like you right now?', pct: 40, opts: [['weight', 'I want support managing my weight'], ['hair', "I've noticed my hair thinning"], ['wellness', 'I want to feel more like myself day to day']] },
  weight1: { q: 'Have you used a GLP-1 medication before?', sub: 'Your provider uses this to plan your starting dose.', pct: 45, opts: [['no', 'No, this would be my first time'], ['yes', "Yes, I'm taking one now"], ['past', 'Yes, in the past']] },
  weight2: { q: 'What matters most to you in a program?', pct: 65, opts: [['price', "A price that doesn't go up with my dose"], ['support', 'Real support and accountability'], ['fast', 'Getting started quickly'], ['all', 'All of the above']] },
  age: { q: 'Two quick checks before you start', sub: 'Becoming is available to adults in all 50 U.S. states.', pct: 85, opts: [['ok', "I'm 18 or older and live in the U.S."], ['no', 'Neither applies to me']] },
};
const GOAL_LABEL: Record<Goal, string> = { weight: 'weight care', hair: 'hair care', wellness: 'daily wellness' };

function Quiz({ start, onClose }: { start: Goal | null; onClose: () => void }) {
  const initial: StepId = start === 'weight' ? 'weight1' : start ? 'age' : 'goal';
  const [history, setHistory] = useState<StepId[]>([initial]);
  const [goal, setGoal] = useState<Goal | null>(start);
  const cur = history[history.length - 1];

  const go = (id: StepId) => setHistory((h) => [...h, id]);
  const pick = (v: string) => {
    if (cur === 'goal' || cur === 'unsure') {
      if (v === 'unsure') return go('unsure');
      setGoal(v as Goal);
      return go(v === 'weight' ? 'weight1' : 'age');
    }
    if (cur === 'weight1') return go('weight2');
    if (cur === 'weight2') return go('age');
    if (cur === 'age') return go(v === 'ok' ? 'done' : 'stop');
  };

  const pct = cur === 'done' || cur === 'stop' ? 100 : STEPS[cur].pct;
  const g = goal ?? 'weight';

  return (
    <div className="lp-quiz" role="dialog" aria-modal="true" aria-label="Find your treatment">
      <div className="q-head">
        <span className="logo"><Logo /></span>
        <button onClick={onClose} aria-label="Close"><Close /></button>
      </div>
      <div className="q-prog"><i style={{ width: `${pct}%` }} /></div>
      <div className="q-body">
        <div className="q-step" key={cur}>
          {cur === 'done' ? (
            <>
              <div className="done-ic"><Tick size={26} /></div>
              <h2>You're a good fit to start {GOAL_LABEL[g]}</h2>
              <p className="sub">Next, complete a short medical intake. A licensed provider in your state will review it, usually within 1 to 2 days.</p>
              <a className="btn btn-dark" style={{ width: '100%', height: 56 }} href={INTAKE[g]}>Continue to intake <Arrow /></a>
              <p className="q-note">Prescription only if a licensed provider determines it is appropriate. Individual results vary.</p>
            </>
          ) : cur === 'stop' ? (
            <>
              <h2>Becoming is for adults in the U.S.</h2>
              <p className="sub">Right now our licensed providers can only care for adults 18 and older who live in one of the 50 U.S. states.</p>
              <button className="btn btn-line" onClick={onClose}>Back to the site</button>
            </>
          ) : (
            <>
              <h2>{STEPS[cur].q}</h2>
              {STEPS[cur].sub && <p className="sub">{STEPS[cur].sub}</p>}
              <div className="opts">
                {STEPS[cur].opts.map(([v, label, small]) => (
                  <button key={v} className="opt" onClick={() => pick(v)}>
                    <span>{label}{small && <small>{small}</small>}</span>
                    <Arrow />
                  </button>
                ))}
              </div>
            </>
          )}
          {history.length > 1 && cur !== 'done' && (
            <button className="q-back" onClick={() => setHistory((h) => h.slice(0, -1))}>Back</button>
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- helpers */
function useScroller() {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  return [ref, scroll] as const;
}

function ScrollCtrl({ onScroll }: { onScroll: (d: number) => void }) {
  return (
    <div className="ctrl">
      <button className="circle" onClick={() => onScroll(-1)} aria-label="Previous"><Arrow left /></button>
      <button className="circle" onClick={() => onScroll(1)} aria-label="Next"><Arrow /></button>
    </div>
  );
}

function CountUp({ to, prefix = '', suffix = '', run }: { to: number; prefix?: string; suffix?: string; run: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return <>{prefix}{n.toLocaleString()}{suffix}</>;
}

/* ------------------------------------------------------------------- page */
export const LandingPage: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [quiz, setQuiz] = useState<{ open: boolean; goal: Goal | null }>({ open: false, goal: null });
  const [slide, setSlide] = useState(0);
  const [dose, setDose] = useState(2);
  const [wellTab, setWellTab] = useState<'all' | 'hair' | 'wellness'>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [statsIn, setStatsIn] = useState(false);

  const [weightRef] = useScroller();
  const [wellRef, scrollWell] = useScroller();
  const [convRef, scrollConv] = useScroller();
  const [guideRef, scrollGuide] = useScroller();

  const openQuiz = useCallback((goal: Goal | null = null) => {
    setDrawer(false);
    setQuiz({ open: true, goal });
  }, []);

  // nav border + sticky mobile CTA
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onScroll = () => {
      setScrolled(el.scrollTop > 8);
      setShowSticky(el.scrollTop > 600);
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // scroll reveal
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }),
      { root, threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
    root.querySelectorAll('.reveal').forEach((n) => io.observe(n));
    const sio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStatsIn(true); sio.disconnect(); } }, { root, threshold: 0.4 });
    if (statsRef.current) sio.observe(statsRef.current);
    return () => { io.disconnect(); sio.disconnect(); };
  }, [wellTab]);

  // hero slideshow
  useEffect(() => {
    const id = window.setTimeout(() => setSlide((s) => (s + 1) % HERO_SLIDES.length), 5000);
    return () => window.clearTimeout(id);
  }, [slide]);

  // escape closes overlays; lock scroll behind them
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setQuiz((q) => ({ ...q, open: false })); setDrawer(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (rootRef.current) rootRef.current.style.overflowY = quiz.open || drawer ? 'hidden' : '';
  }, [quiz.open, drawer]);

  const weight = PRODUCTS.filter((p) => p.row === 'weight');
  const wellness = PRODUCTS.filter((p) =>
    p.row === 'wellness' && (wellTab === 'all' || (wellTab === 'hair' ? p.intake === 'hair' : p.intake === 'wellness')),
  );

  const productCard = (p: Product) => (
    <article className="pcard" key={p.slug}>
      <button className="pimg" onClick={() => openQuiz(p.intake)} aria-label={`Get started with ${p.name}`}>
        <img src={IMG(p.img)} alt={p.name} loading="lazy" />
        {p.badge && <span className="badge">{p.badge}</span>}
        <span className="quick"><span className="btn btn-light btn-sm">Check eligibility <Arrow /></span></span>
      </button>
      <div className="pmeta">
        <h3>{p.name}<span className="rx">Rx</span></h3>
        <div className="gen">{p.gen}</div>
        <div className="price">Starting at <b>${p.mo}/mo</b></div>
        <div className="bill">Billed ${p.billed} every 3 months</div>
        <span className="status">{p.status}</span>
        <div className="pbtns">
          <a className="btn btn-dark btn-sm" href={INTAKE[p.intake]}>Get started</a>
          <button className="btn btn-line btn-sm" onClick={() => openQuiz(p.intake)}>Take the quiz</button>
        </div>
      </div>
    </article>
  );

  return (
    <div className="lp" ref={rootRef}>
      <div className="promo">
        One all-in price at every dose, with no membership fee.
        <button onClick={() => openQuiz()}>See if you qualify</button>
      </div>

      {/* ------------------------------------------------------------ NAV */}
      <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap nav-in">
          <a className="logo" href="#top" aria-label="Becoming home"><Logo /></a>
          <ul className="menu">
            <li>
              <a className="top" href="#weight">Weight Care <Chevron /></a>
              <div className="mega"><div className="mega-in">
                <div><a className="see" href="#weight">See all weight care <Arrow /></a></div>
                <div><h6>Weight care treatments</h6><ul>
                  <li><a href="#weight">Semaglutide <span className="rx">Rx</span></a></li>
                  <li><a href="#weight">Tirzepatide <span className="rx">Rx</span></a></li>
                  <li><button onClick={() => openQuiz('weight')}>Find my treatment</button></li>
                </ul></div>
                <div><h6>Included with every plan</h6><ul>
                  <li><a href="#included">Personalized workout plan</a></li>
                  <li><a href="#included">Nutrition calculator</a></li>
                  <li><a href="#community">The Becoming Community</a></li>
                </ul></div>
                <a className="feat" href="#weight"><img src={IMG('banner.webp')} alt="" /><b>$99/mo, all-in</b>Same price at every dose of semaglutide.</a>
              </div></div>
            </li>
            <li>
              <a className="top" href="#wellness">Hair <Chevron /></a>
              <div className="mega"><div className="mega-in">
                <div><a className="see" href="#wellness">See all hair care <Arrow /></a></div>
                <div><h6>Hair treatments</h6><ul>
                  <li><a href="#wellness">Finasteride <span className="rx">Rx</span></a></li>
                </ul></div>
                <div><h6>About the program</h6><ul>
                  <li><a href="#how">How it works</a></li>
                  <li><a href="#faq">FAQs</a></li>
                </ul></div>
                <a className="feat" href="#wellness"><img src={IMG('heroMan.webp')} alt="" /><b>From $49/mo</b>A 90-day supply, shipped discreetly, with ongoing provider support.</a>
              </div></div>
            </li>
            <li>
              <a className="top" href="#wellness">Daily Wellness <Chevron /></a>
              <div className="mega"><div className="mega-in">
                <div><a className="see" href="#wellness">See all daily wellness <Arrow /></a></div>
                <div><h6>Wellness treatments</h6><ul>
                  <li><a href="#wellness">Sermorelin <span className="rx">Rx</span></a></li>
                  <li><a href="#wellness">PT-141 <span className="rx">Rx</span></a></li>
                  <li><a href="#wellness">Glutathione <span className="rx">Rx</span></a></li>
                  <li><a href="#wellness">NAD+ Standard <span className="rx">Rx</span></a></li>
                </ul></div>
                <div><h6>About the program</h6><ul>
                  <li><a href="#how">How it works</a></li>
                  <li><a href="#faq">FAQs</a></li>
                </ul></div>
                <a className="feat" href="#wellness"><img src={IMG('heroStretch.webp')} alt="" /><b>Shipped cold</b>A 3-month supply plus everything you need, reviewed by a licensed provider.</a>
              </div></div>
            </li>
            <li><a className="top" href="#community">Community</a></li>
            <li><a className="top" href="#guides">Guides</a></li>
            <li><a className="top" href="#founders">About</a></li>
          </ul>
          <div className="nav-right">
            <Link className="login" to="/login">Log in</Link>
            <Link className="login signup" to="/signup">Create account</Link>
            <button className="btn btn-dark btn-sm" onClick={() => openQuiz()}>Get started</button>
            <button className="burger" onClick={() => setDrawer(true)} aria-label="Open menu">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7h18M3 12h18M3 17h18" /></svg>
            </button>
          </div>
        </div>
      </header>

      <div className={`lp-drawer ${drawer ? 'open' : ''}`} aria-hidden={!drawer}>
        <div className="d-head"><span className="logo"><Logo /></span><button onClick={() => setDrawer(false)} aria-label="Close menu"><Close /></button></div>
        <details><summary>Weight Care</summary><div className="sub"><a href="#weight" onClick={() => setDrawer(false)}>See all weight care</a><button onClick={() => openQuiz('weight')}>Find my treatment</button></div></details>
        <details><summary>Hair</summary><div className="sub"><a href="#wellness" onClick={() => setDrawer(false)}>Finasteride</a></div></details>
        <details><summary>Daily Wellness</summary><div className="sub"><a href="#wellness" onClick={() => setDrawer(false)}>Sermorelin, PT-141, Glutathione, NAD+</a></div></details>
        <a className="dlink" href="#community" onClick={() => setDrawer(false)}>Community</a>
        <a className="dlink" href="#guides" onClick={() => setDrawer(false)}>Health guides</a>
        <a className="dlink" href="#founders" onClick={() => setDrawer(false)}>Our story</a>
        <a className="dlink" href="#faq" onClick={() => setDrawer(false)}>FAQs</a>
        <div className="foot">
          <button className="btn btn-dark" onClick={() => openQuiz()}>Get started</button>
          <Link className="btn btn-line" to="/login">Log in</Link>
          <Link className="btn btn-line" to="/patient/signup">Patient signup</Link>
          <Link className="btn btn-line" to="/affiliate/signup">Affiliate signup</Link>
        </div>
      </div>

      <main id="top">
        {/* ---------------------------------------------------------- HERO */}
        <section className="hero">
          <div className="wrap">
            <div className="hero-top">
              <div className="rise">
                <h1 className="h-xl">Care that meets you <em className="s">where you are</em></h1>
                <p className="sub">Provider-guided weight, hair and daily wellness care, with one honest price at every dose and real support built in.</p>
                <div className="hero-cta">
                  <button className="btn btn-dark" onClick={() => openQuiz()}>Find my treatment <Arrow /></button>
                  <a className="btn btn-line" href="#how">How it works</a>
                </div>
              </div>
              <ul className="checks rise" style={{ animationDelay: '.1s' }}>
                <li><span className="ic"><IconCheckCircle /></span>Licensed providers in all 50 states</li>
                <li><span className="ic"><IconShield /></span>Medication from licensed U.S. pharmacies</li>
                <li><span className="ic"><IconCard /></span>One all-in price at every dose</li>
                <li><span className="ic"><IconPhone /></span>Start 100% online in about 10 minutes</li>
              </ul>
            </div>

            <div className="bento">
              <div className="bento-left">
                <button className="tile tile-big rise" style={{ animationDelay: '.15s' }} onClick={() => openQuiz('weight')}>
                  <img src={IMG('heroKit.webp')} alt="" />
                  <div className="tile-in">
                    <h2>See if weight care is right for you</h2>
                    <span className="btn btn-dark btn-sm go">Start now <Arrow /></span>
                  </div>
                </button>
                <div className="bento-small">
                  <button className="tile tile-sm light-text rise" style={{ animationDelay: '.25s' }} onClick={() => openQuiz('hair')}>
                    <img src={IMG('heroMan.webp')} alt="" />
                    <div className="tile-in"><h2>Hair care from $49/mo</h2><span className="btn btn-light btn-sm btn-icon go" aria-hidden><Arrow /></span></div>
                  </button>
                  <button className="tile tile-sm light-text rise" style={{ animationDelay: '.35s' }} onClick={() => openQuiz('wellness')}>
                    <img src={IMG('heroStretch.webp')} alt="" />
                    <div className="tile-in"><h2>Daily wellness, provider-reviewed</h2><span className="btn btn-light btn-sm btn-icon go" aria-hidden><Arrow /></span></div>
                  </button>
                </div>
              </div>
              <div className="tile tile-tall rise" style={{ animationDelay: '.2s' }}>
                <div className="hs">
                  {HERO_SLIDES.map((s, i) => (
                    <div key={s} className={`sl ${i === slide ? 'on' : ''}`}><img src={IMG(s)} alt="" /></div>
                  ))}
                </div>
                <div className="tile-in">
                  <div>
                    <h2>Weight care built around your life</h2>
                    <span className="chip"><i />Provider-guided · from $99/mo</span>
                  </div>
                  <div className="hs-foot">
                    <span className="hs-dots">
                      {HERO_SLIDES.map((s, i) => (
                        <button key={s} className={i === slide ? 'on' : i < slide ? 'done' : ''} onClick={() => setSlide(i)} aria-label={`Show slide ${i + 1}`} />
                      ))}
                    </span>
                    <button className="btn btn-dark btn-sm" onClick={() => openQuiz('weight')}>Start now <Arrow /></button>
                  </div>
                </div>
              </div>
            </div>

            <div className="stats" ref={statsRef}>
              <div className="stat"><b><CountUp to={50} run={statsIn} /></b><span>U.S. states with licensed providers</span></div>
              <div className="stat"><b>~<CountUp to={10} run={statsIn} /> min</b><span>to finish your online intake</span></div>
              <div className="stat"><b>1–2 days</b><span>for a provider to review it, usually</span></div>
              <div className="stat"><b><CountUp to={0} prefix="$" run={statsIn} /></b><span>membership fees, ever</span></div>
            </div>
          </div>

          <div className="marquee" aria-label="Why Becoming">
            <div className="mq-track">
              {[...MARQUEE, ...MARQUEE].map((t, i) => <span key={i} aria-hidden={i >= MARQUEE.length}>{t}</span>)}
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------- BANNER */}
        <section className="banner" id="weight">
          <img src={IMG('banner.webp')} alt="" />
          <div className="wrap">
            <div className="reveal">
              <h2 className="h-lg">One price at every dose.<br />No <em className="s" style={{ color: '#fff' }}>"starts at"</em> surprises.</h2>
              <button className="btn btn-light" onClick={() => openQuiz('weight')}>Start weight care <Arrow /></button>
            </div>
            <div className="dose reveal">
              <small>Semaglutide, all-in</small>
              <div className="big">$99<sub>/mo</sub></div>
              <small>Billed $297 every 3 months</small>
              <label htmlFor="lp-dose"><span>Your dose</span><b>{DOSES[dose]}</b></label>
              <input id="lp-dose" type="range" min={0} max={DOSES.length - 1} step={1} value={dose} onChange={(e) => setDose(Number(e.target.value))} />
              <div className="ticks">{DOSES.map((d) => <span key={d}>{d}</span>)}</div>
              <span className="same"><Tick size={12} /> Still $99/mo at {DOSES[dose]}</span>
            </div>
            <p className="fine">Billed every 3 months. Prescription only if a licensed provider determines it is appropriate. Dose is set by your provider; the slider is illustrative. Individual results vary.</p>
          </div>
        </section>

        {/* ------------------------------------------------------ PRODUCTS */}
        <section className="prow">
          <div className="wrap">
            <div className="sec-head reveal">
              <div>
                <span className="eyebrow">Weight care</span>
                <h2 className="h-md">GLP-1 care, priced <em className="s">honestly</em></h2>
              </div>
            </div>
            <div className="scroller reveal" ref={weightRef}>
              {weight.map(productCard)}
              <button className="qcard" onClick={() => openQuiz('weight')}>
                <div><h3>Not sure which is right for you?</h3><p>Answer a few quick questions and a licensed provider will recommend a plan, if appropriate.</p></div>
                <span className="btn btn-promo btn-sm" style={{ width: 'max-content' }}>Take the quiz <Arrow /></span>
              </button>
            </div>
            <p className="safety"><b>Safety info:</b> GLP-1 medications should not be used if you or a family member has had medullary thyroid cancer or Multiple Endocrine Neoplasia syndrome type 2 (MEN2), or if you are pregnant. Common side effects include nausea, constipation, diarrhea and reduced appetite; tirzepatide may also cause vomiting. Some medications may be compounded; compounded drugs are not FDA-approved and are not reviewed by the FDA for safety, effectiveness or quality.</p>
          </div>
        </section>

        <section className="prow" id="wellness">
          <div className="wrap">
            <div className="sec-head reveal">
              <div>
                <span className="eyebrow">Hair &amp; daily wellness</span>
                <h2 className="h-md">Feel more like <em className="s">yourself</em></h2>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="tabs" role="tablist">
                  {(['all', 'hair', 'wellness'] as const).map((t) => (
                    <button key={t} role="tab" aria-selected={wellTab === t} className={wellTab === t ? 'on' : ''} onClick={() => setWellTab(t)}>
                      {t === 'all' ? 'All' : t === 'hair' ? 'Hair' : 'Wellness'}
                    </button>
                  ))}
                </div>
                <ScrollCtrl onScroll={scrollWell} />
              </div>
            </div>
            <div className="scroller" ref={wellRef} key={wellTab}>{wellness.map(productCard)}</div>
            <p className="safety"><b>Safety info:</b> All treatments are prescription only and require an online consultation with a licensed provider, who reviews your health history and current medications before deciding whether a treatment is appropriate. Finasteride should not be used or handled by anyone who is or may become pregnant.</p>
          </div>
        </section>

        {/* --------------------------------------------------------- GOALS */}
        <section className="goals">
          <div className="wrap">
            <div className="goals-hero"><img src={IMG('community.webp')} alt="" /></div>
            <div className="goals-box reveal">
              <h2 className="h-md">Treatments for where you are <em className="s">right now</em></h2>
              <div className="goal-grid">
                {[
                  { img: 'semaglutide.webp', label: 'Start weight care', act: () => openQuiz('weight') },
                  { img: 'finasteride.webp', label: 'Support thicker hair', act: () => openQuiz('hair') },
                  { img: 'nad.webp', label: 'Explore daily wellness', act: () => openQuiz('wellness') },
                  { img: 'heroKit.webp', label: 'Not sure? Take the quiz', act: () => openQuiz() },
                  { img: 'community.webp', label: 'Join the Community', href: '#community' },
                  { img: 'heroStretch.webp', label: 'Get your workout plan', href: '#included' },
                ].map((g) => {
                  const inner = (<><span className="th"><img src={IMG(g.img)} alt="" /></span>{g.label}<span className="go2"><Arrow /></span></>);
                  return g.href
                    ? <a key={g.label} className="goal" href={g.href}>{inner}</a>
                    : <button key={g.label} className="goal" onClick={g.act}>{inner}</button>;
                })}
              </div>
            </div>
          </div>
        </section>

        {/* -------------------------------------------------- HOW IT WORKS */}
        <section className="features" id="how">
          <div className="wrap">
            <div className="sec-head reveal">
              <div><span className="eyebrow">How it works</span><h2 className="h-lg">100% online.<br /><em className="s">Supported</em> all the way.</h2></div>
              <button className="btn btn-dark" onClick={() => openQuiz()}>Start your intake <Arrow /></button>
            </div>
            <div className="fgrid">
              <div className="fcard reveal" style={{ background: 'var(--stone)' }}>
                <span className="num">1</span>
                <h3>Answer a few questions</h3>
                <p>A 10-minute online intake about your health, history and goals.</p>
                <div className="mock">
                  <div className="t">Your intake <small>~10 min</small></div>
                  <div className="prog"><i /></div>
                  <div className="row"><span>Health history</span><span className="ok">✓</span></div>
                  <div className="row"><span>Goals</span><span className="ok">✓</span></div>
                  <div className="row"><span>Current medications</span><span style={{ color: 'var(--muted)' }}>Next</span></div>
                </div>
              </div>
              <div className="fcard photo reveal" style={{ transitionDelay: '.1s' }}>
                <img src={IMG('messaging.webp')} alt="" />
                <span className="num">2</span>
                <h3>A licensed provider reviews it</h3>
                <p>Usually within 1 to 2 days. If treatment is appropriate, they build your plan and stay on call for questions.</p>
                <div className="bubble">
                  <div className="who"><i>Rx</i><span><b>Your provider</b> · Care team</span></div>
                  Your plan is ready. Message me any time if you have questions about your first week.
                </div>
              </div>
              <div className="fcard reveal" style={{ background: 'var(--mist)', transitionDelay: '.2s' }}>
                <span className="num">3</span>
                <h3>Delivered to your door</h3>
                <p>A 3-month supply ships free and discreetly, cold-packed when needed.</p>
                <div className="mock">
                  <div className="t">Order status <small>Free shipping</small></div>
                  <div className="day"><span className="dot done">✓</span>Prescription approved</div>
                  <div className="day"><span className="dot done">✓</span>Packed at the pharmacy</div>
                  <div className="day"><span className="dot">→</span>Out for delivery</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------- CONVENIENT */}
        <section className="conv" id="convenient">
          <div className="wrap">
            <div className="sec-head reveal">
              <h2 className="h-lg">100% convenient.<br />Care that <em className="s">fits your life.</em></h2>
              <ScrollCtrl onScroll={scrollConv} />
            </div>
            <div className="conv-row reveal" ref={convRef}>
              {CONV.map((c, i) => (
                <button key={c.img} className="ccard" onClick={() => openQuiz()}>
                  <img src={IMG(c.img)} alt="" loading="lazy" />
                  <div className="ctext"><small>{c.tag}</small><b>{c.title}</b></div>
                  <span className="cnum">0{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------- BONUSES */}
        <section className="bonus" id="included">
          <div className="wrap">
            <div className="sec-head reveal">
              <div><span className="pill">Free with every plan</span><h2 className="h-lg" style={{ marginTop: 16 }}>More than a <em className="s">prescription</em></h2></div>
              <p>Every Becoming plan comes with three tools to help you build the habits around your treatment, at no extra cost.</p>
            </div>
            <div className="bgrid">
              <div className="bcard c-stone reveal">
                <span className="pill" style={{ background: '#fff', width: 'max-content' }}>Bonus 1</span>
                <h3>Your personalized workout plan</h3>
                <p>Short, doable sessions matched to your schedule and fitness level, updated as you go.</p>
                <div className="phone" aria-hidden><div className="screen">
                  <div className="scr-h"><b>Your plan</b><small>Week 3</small></div>
                  <div className="wk-top">
                    <svg className="ring" viewBox="0 0 48 48"><circle className="bg" cx="24" cy="24" r="20" /><circle className="fg" cx="24" cy="24" r="20" /></svg>
                    <div><b>3 of 5 done</b><small>Nice and steady this week</small></div>
                  </div>
                  <div>
                    <div className="wk-day done"><span className="ck" /><span>Mon · Strength</span><em>25 min</em></div>
                    <div className="wk-day done"><span className="ck" /><span>Tue · Brisk walk</span><em>30 min</em></div>
                    <div className="wk-day done"><span className="ck" /><span>Thu · Full body</span><em>20 min</em></div>
                    <div className="wk-day"><span className="ck" /><span>Sat · Mobility</span><em>15 min</em></div>
                  </div>
                  <div className="wk-play"><div><b style={{ fontSize: 13 }}>Today: Lower body</b><br /><small style={{ opacity: .7 }}>6 moves · 20 min</small></div><i>▶</i></div>
                </div></div>
              </div>
              <div className="bcard c-photo reveal" style={{ transitionDelay: '.1s' }}>
                <img src={IMG('community.webp')} alt="" />
                <span className="pill" style={{ width: 'max-content' }}>Bonus 2</span>
                <h3>The Becoming Community</h3>
                <p>Weekly live sessions, real-talk threads and accountability circles with people on the same road.</p>
                <div className="phone" aria-hidden><div className="screen">
                  <div className="scr-h"><b>Community</b><span className="live">LIVE THU</span></div>
                  <div className="cm-feed">
                    <div className="cm-event"><div><b>Thursday check-in</b><small>7:00 PM ET · 42 going</small></div><span>Join</span></div>
                    <div className="cm-msg"><span className="av" style={{ background: '#8a5a44' }}>TJ</span><div className="bub"><small>Tasha J.</small>Meal-prep Sunday thread is up. Drop your go-to lunch!</div></div>
                    <div className="cm-msg"><span className="av" style={{ background: '#3f5e4c' }}>DM</span><div className="bub"><small>Darnell M.</small>Hit all my walks this week. Accountability works.<br /><span className="cm-react">👏 18</span></div></div>
                    <div className="cm-msg me"><span className="av" style={{ background: '#141210' }}>You</span><div className="bub"><small>You</small>See y'all Thursday 🙌</div></div>
                  </div>
                </div></div>
              </div>
              <div className="bcard c-mist reveal" style={{ transitionDelay: '.2s' }}>
                <span className="pill" style={{ background: '#fff', width: 'max-content' }}>Bonus 3</span>
                <h3>Nutrition calculator</h3>
                <p>Daily protein, calorie and water targets built from your body and goals, so every meal has a plan.</p>
                <div className="phone" aria-hidden><div className="screen">
                  <div className="scr-h"><b>Today's targets</b><small>Auto-calculated</small></div>
                  <div className="nt-in"><div><small>Goal</small><b>Steady progress</b></div><div><small>Activity</small><b>Moderate</b></div></div>
                  <div className="nt-cal">
                    <svg className="donut" viewBox="0 0 76 76">
                      <circle cx="38" cy="38" r="31" stroke="#eef0f1" />
                      <circle className="seg" cx="38" cy="38" r="31" stroke="#141210" style={{ '--d': '58 200' } as React.CSSProperties} />
                      <circle className="seg" cx="38" cy="38" r="31" stroke="#c79a7c" strokeDashoffset="-60" style={{ '--d': '62 200' } as React.CSSProperties} />
                      <circle className="seg" cx="38" cy="38" r="31" stroke="#e3dccf" strokeDashoffset="-124" style={{ '--d': '70 200' } as React.CSSProperties} />
                    </svg>
                    <div>
                      <div className="kc">1,750</div><small>calories / day</small>
                      <div className="legend"><span><i style={{ background: '#141210' }} />Protein</span><span><i style={{ background: '#c79a7c' }} />Carbs</span><span><i style={{ background: '#e3dccf' }} />Fat</span></div>
                    </div>
                  </div>
                  <div className="nt-row"><span>Protein</span><b>110 g</b></div><div className="nt-bar"><i style={{ '--w': '64%' } as React.CSSProperties} /></div>
                  <div className="nt-row"><span>Fiber</span><b>28 g</b></div><div className="nt-bar"><i style={{ '--w': '52%' } as React.CSSProperties} /></div>
                  <div className="nt-row"><span>Water</span><b>2.5 L</b></div><div className="nt-bar"><i style={{ '--w': '72%' } as React.CSSProperties} /></div>
                </div></div>
              </div>
            </div>
            <p className="fine2">The workout plan, community and nutrition calculator are wellness resources, not medical advice. Screens shown are illustrative.</p>
          </div>
        </section>

        {/* -------------------------------------------------------- GUIDES */}
        <section className="guides" id="guides">
          <div className="wrap">
            <div className="sec-head reveal">
              <div><span className="eyebrow">Health guides</span><h2 className="h-md">Read up, <em className="s">no jargon</em></h2></div>
              <ScrollCtrl onScroll={scrollGuide} />
            </div>
            <div className="scroller reveal" ref={guideRef}>
              {GUIDES.map((g) => (
                <a key={g.title} className="gcard" href={SITE + g.path}>
                  <div className="gimg"><img src={IMG(g.img)} alt="" loading="lazy" /><span className="read">{g.mins}</span></div>
                  <div className="gcat">{g.cat}</div>
                  <h3>{g.title}</h3>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* --------------------------------------------------------- PROOF */}
        <section className="proof" id="stories">
          <div className="wrap proof-in">
            <div className="wall reveal" aria-hidden>
              {[
                ['hero1.webp', 'conv1.webp', 'conv3.webp'],
                ['hero2.webp', 'conv2.webp', 'community.webp'],
                ['hero3.webp', 'conv4.webp', 'hero4.webp'],
              ].map((col, ci) => (
                <div className="wcol" key={ci}>
                  {[...col, ...col].map((src, i) => <div className="wtile" key={i}><img src={IMG(src)} alt="" loading="lazy" /></div>)}
                </div>
              ))}
            </div>
            <div className="reveal">
              <div className="stat-ey"><span style={{ width: 16, height: 16, display: 'inline-flex' }}><IconCheckCircle /></span>Licensed providers in all 50 states</div>
              <div className="stat-big">$0</div>
              <div className="stat-sub">membership fees, ever</div>
              <p className="quote">"The price you see is the price you pay."<small>The Becoming pricing promise</small></p>
              <div className="promise">
                <div><b>Same price, every dose</b>Your monthly price doesn't climb as your dose changes.</div>
                <div><b>No contracts</b>Pause or cancel before your next billing date.</div>
                <div><b>HSA / FSA friendly</b>Many clients pay with pre-tax health funds.</div>
                <div><b>Free shipping</b>Discreet, and cold-packed when needed.</div>
              </div>
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------- COMMUNITY */}
        <section className="cmty" id="community">
          <div className="wrap cmty-in">
            <div className="reveal">
              <span className="eyebrow">The Becoming Community</span>
              <h2 className="h-lg">You're not doing this <em className="s">alone.</em></h2>
              <p className="lead" style={{ marginTop: 18, maxWidth: 560 }}>Every plan includes access to our private community. It's where clients talk about what to watch for, share high-protein meals, cheer on each other's walks and ask anything without being judged.</p>
              <ul className="cmty-feats">
                <li><b>Weekly live sessions</b><span>Q&amp;As on nutrition, movement and getting the most from your treatment.</span></li>
                <li><b>Real talk threads</b><span>Side effects, plateaus, wins. Ask what you'd ask a friend who's been there.</span></li>
                <li><b>Accountability circles</b><span>Small groups that check in, so the habits stick on the busy weeks too.</span></li>
              </ul>
              <button className="btn btn-dark" onClick={() => openQuiz()}>Join the Community <Arrow /></button>
              <p className="cmty-note">Included free with every plan.</p>
            </div>
            <div className="circle-card reveal" aria-hidden>
              <div className="cc-head"><span className="cc-title">The Becoming Circle</span><span className="cc-priv">Private</span></div>
              <div className="cc-live"><small>This week · <span className="livedot" />Live</small><b>Protein, plateaus &amp; patience</b><span>Thursday · 7pm ET · with our care team</span></div>
              <div className="cc-q"><small>Becoming Community</small><i>"What's everybody eating for protein this week?"</i><span>Live Q&amp;A Thursday · 7pm ET</span></div>
              <div className="cc-row"><div><small>Nutrition</small><b>Easy 30g protein breakfasts</b></div><span>Weekly thread</span></div>
              <div className="cc-row"><div><small>Movement</small><b>Saturday walk check-in</b></div><span>Every weekend</span></div>
              <div className="cc-row"><div><small>Ask anything</small><b>Dose increase week: what helped you?</b></div><span>Open Q&amp;A</span></div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ FOUNDERS */}
        <section className="experts" id="founders">
          <div className="wrap">
            <div className="experts-in">
              <div className="reveal">
                <span className="eyebrow">Our story</span>
                <h2 className="h-lg">Built by people who have <em className="s">walked this road</em></h2>
                <p className="lead" style={{ marginTop: 18 }}>Imani and Chris built the wellness brand they wished existed: quality care, fair pricing, and a community where Black women and men see themselves front and center. Becoming is meant to feel like home.</p>
                <ul className="pillars">
                  <li><b><i><Tick size={12} /></i>Licensed providers</b><span>Independent, licensed providers in your state review every intake</span></li>
                  <li><b><i><Tick size={12} /></i>Licensed U.S. pharmacies</b><span>Medication ships from licensed U.S. pharmacies, cold-packed when needed</span></li>
                  <li><b><i><Tick size={12} /></i>Real support</b><span>Community, workout plan and nutrition tools with every plan</span></li>
                </ul>
                <a className="btn btn-line" href={`${SITE}/our-story`}>Read our story <Arrow /></a>
              </div>
              <div className="people">
                <div className="person reveal">
                  <div className="mono">I</div>
                  <h4>Imani</h4><div className="role">Co-founder</div>
                  <p>Years in women's fitness and her own weight journey, including surgery, four kids and later GLP-1 care. The support is what made it last.</p>
                </div>
                <div className="person reveal" style={{ transitionDelay: '.1s' }}>
                  <div className="mono">C</div>
                  <h4>Chris</h4><div className="role">Co-founder</div>
                  <p>Ten years in the military building physiques, his own included. Now focused on helping men feel strong through hormone health.</p>
                </div>
              </div>
            </div>
            <div className="accred reveal">
              <div className="item">
                <a className="seal" href={LEGITSCRIPT_URL} target="_blank" rel="noopener noreferrer" aria-label="Verify LegitScript certification"><img src={IMG('seal.png')} alt="LegitScript Certified" /></a>
                <span>LegitScript certified</span>
              </div>
              <div className="item"><IconCheckCircle />Licensed providers · 50 states</div>
              <div className="item"><IconShield />Licensed U.S. pharmacies</div>
              <div className="item"><IconCard />HSA / FSA friendly</div>
              <div className="item"><IconBox />Free, discreet shipping</div>
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------------- FAQ */}
        <section className="faq" id="faq">
          <div className="wrap faq-in">
            <div className="faq-side reveal">
              <span className="eyebrow">FAQ</span>
              <h2 className="h-lg">Straight <em className="s">answers</em></h2>
              <p>Still have a question? Our care team answers messages every day.</p>
              <a className="btn btn-line" href="mailto:admin@becomingwelltoday.com">Contact us <Arrow /></a>
            </div>
            <div className="reveal">
              {FAQS.map((f, i) => (
                <div key={f.q} className={`qa ${openFaq === i ? 'open' : ''}`}>
                  <button onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i}>
                    {f.q}
                    <span className="pm"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg></span>
                  </button>
                  <div className="ans"><div><p>{f.a}</p></div></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------- FINAL CTA */}
        <section className="final">
          <div className="wrap">
            <div className="final-in reveal">
              <img src={IMG('hero4.webp')} alt="" />
              <h2 className="h-lg">Your next chapter starts with <em className="s" style={{ color: 'var(--promo)' }}>ten minutes.</em></h2>
              <div>
                <p>Answer a few questions, get reviewed by a licensed provider, and see one honest price before you commit.</p>
                <div className="cta">
                  <button className="btn btn-promo" onClick={() => openQuiz()}>Get started <Arrow /></button>
                  <a className="btn btn-line" href="#faq">Read the FAQ</a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* -------------------------------------------------------- FOOTER */}
      <footer>
        <div className="wrap">
          <div className="f-top">
            <div className="f-brand">
              <span className="logo"><Logo /></span>
              <p>Provider-guided care, one honest price, and a community that has your back.</p>
            </div>
            <div><h5>Popular</h5><ul>
              <li><a href="#weight">Weight care</a></li><li><a href="#weight">Semaglutide</a></li><li><a href="#weight">Tirzepatide</a></li><li><a href="#wellness">Finasteride</a></li><li><a href="#wellness">Daily wellness</a></li>
            </ul></div>
            <div><h5>About</h5><ul>
              <li><a href="#founders">Founders</a></li><li><a href="#community">The Community</a></li><li><a href="#guides">Health guides</a></li><li><a href="#how">How it works</a></li>
            </ul></div>
            <div><h5>Support</h5><ul>
              <li><a href="mailto:admin@becomingwelltoday.com">Contact us</a></li><li><a href="#faq">FAQ</a></li><li><a href={`${SITE}/legal/refunds`}>Returns &amp; refunds</a></li><li><Link to="/login">Client login</Link></li><li><Link to="/signup">Create account</Link></li><li><Link to="/patient/signup">Patient signup</Link></li><li><Link to="/affiliate/signup">Affiliate signup</Link></li>
            </ul></div>
            <div><h5>Legal</h5><ul>
              <li><a href={`${SITE}/legal/terms`}>Terms</a></li><li><a href={`${SITE}/legal/privacy`}>Privacy</a></li><li><a href={`${SITE}/legal/telehealth-consent`}>Telehealth consent</a></li>
            </ul></div>
          </div>
          <div className="f-big" aria-hidden>Becoming</div>
          <div className="f-bottom">
            <a className="seal sm" href={LEGITSCRIPT_URL} target="_blank" rel="noopener noreferrer" aria-label="Verify LegitScript certification"><img src={IMG('seal.png')} alt="LegitScript Certified" /></a>
            <div>
              <p>Prescription products require an online consultation with a licensed healthcare provider who will determine whether a prescription is appropriate. Becoming connects clients with independent, licensed healthcare providers through telehealth and is not a pharmacy.</p>
              <p>Some medications may be compounded. Compounded drugs are not FDA-approved and are not reviewed by the FDA for safety, effectiveness or quality. Medication appearance varies by pharmacy. Individual results vary. The workout plan, community and nutrition calculator are wellness resources, not medical advice.</p>
              <p>© 2026 Becoming Wellness. All rights reserved.</p>
            </div>
          </div>
        </div>
      </footer>

      <div className={`sticky-cta ${showSticky ? 'show' : ''}`}>
        <button className="btn btn-dark" onClick={() => openQuiz()}>Get started <Arrow /></button>
      </div>

      {quiz.open && <Quiz start={quiz.goal} onClose={() => setQuiz({ open: false, goal: null })} />}
    </div>
  );
};

export default LandingPage;
