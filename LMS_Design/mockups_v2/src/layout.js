// Shared sidebar + top bar. Call renderLayout('dashboard') etc.
function renderLayout(active) {
  const nav = [
    ['dashboard', 'Dashboard', 'dashboard', 'indigo', 'Your home page'],
    ['courses', 'My Courses', 'book', 'blue', 'Lectures & materials'],
    ['assignments', 'Assignments', 'clipboard', 'orange', 'Homework to submit', 3],
    ['grades', 'Grades', 'chart', 'green', 'See your marks'],
    ['calendar', 'Calendar', 'calendar', 'pink', 'Dates & classes'],
    ['messages', 'Messages', 'message', 'violet', 'Talk to teachers', 2],
  ];
  const item = ([key, label, ic, color, hint, badge]) => `
    <a class="nav-item ${key === active ? 'active' : ''}" style="--c: var(--${color}); --cs: var(--${color}-soft)">
      <span class="nav-ico"><i data-i="${ic}" data-s="20"></i></span>
      <span class="nav-txt"><b>${label}</b><small>${hint}</small></span>
      ${badge ? `<span class="badge">${badge}</span>` : ''}
    </a>`;

  document.getElementById('sidebar').innerHTML = `
    <div class="brand">
      <div class="logo"><i data-i="cap" data-s="26"></i></div>
      <div><div class="brand-name">LearnHub</div><div class="brand-sub">Student Portal</div></div>
    </div>
    <div class="nav-label">MENU</div>
    <nav>${nav.map(item).join('')}</nav>
    <div class="nav-sep"></div>
    <nav>
      ${item(['settings', 'Settings', 'settings', 'slate', 'Profile & password'])}
      ${item(['logout', 'Log out', 'logout', 'red', 'Sign out safely'])}
    </nav>
    <div class="help-card">
      <div class="help-ico"><i data-i="help" data-s="24"></i></div>
      <b>New to LearnHub?</b>
      <p>Take a quick 2-minute tour to learn where everything is.</p>
      <button class="btn btn-white"><i data-i="play" data-s="14"></i> Start tour</button>
    </div>`;

  document.getElementById('topbar').innerHTML = `
    <div class="search"><i data-i="search" data-s="20"></i><span>Search courses, lectures, assignments…</span><kbd>Ctrl K</kbd></div>
    <div class="top-right">
      <button class="icon-btn" style="--c: var(--blue); --cs: var(--blue-soft)"><i data-i="help" data-s="20"></i></button>
      <button class="icon-btn" style="--c: var(--orange); --cs: var(--orange-soft)"><i data-i="bell" data-s="20"></i><span class="dot">4</span></button>
      <div class="me">
        <div class="avatar">AK</div>
        <div><b>Ali Khan</b><small>Student · BSCS</small></div>
      </div>
    </div>`;
}
