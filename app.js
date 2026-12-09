const STORAGE_KEY = 'pinancial_rafi_v2';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const DEFAULT_ACCOUNTS = ['BNI', 'GoPay', 'OVO', 'ShopeePay', 'Cash', 'Tabungan'];
const DEFAULT_CATEGORIES = ['Bayar Kos', 'Transportasi', 'Makan', 'Ngopi', 'Jajan', 'Rokok', 'Laundry'];
const DEFAULT_PLATFORMS = ['ShopeePay Later', 'GoPay Pinjam', 'AdaKami'];

const todayISO = () => new Date().toISOString().slice(0, 10);

const defaultState = () => ({
  profile: {
    name: 'Rafi Ramdani Fadhilah',
    avatar: 'assets/images/profile.png'
  },
  selectedYear: new Date().getFullYear(),
  selectedMonth: new Date().getMonth(),
  selectedDailyDate: todayISO(),
  calendarViewYear: new Date().getFullYear(),
  calendarViewMonth: new Date().getMonth(),
  accounts: [...DEFAULT_ACCOUNTS],
  balances: {
    'BNI': 0,
    'GoPay': 0,
    'OVO': 0,
    'ShopeePay': 0,
    'Cash': 0,
    'Tabungan': 0
  },
  categories: [...DEFAULT_CATEGORIES],
  dailyBudgets: {
    'Bayar Kos': 0,
    'Transportasi': 50000,
    'Makan': 75000,
    'Ngopi': 35000,
    'Jajan': 30000,
    'Rokok': 35000,
    'Laundry': 25000
  },
  loanPlatforms: [...DEFAULT_PLATFORMS],
  monthlySalary: 0,
  monthlyMandatory: 0,
  transactions: [],
  loans: [],
  wishlistGoals: [],
  consultHistory: []
});

let state = loadState();
let currentTab = 'beranda';
let secercahFilterAccount = 'ALL';
const animatedNumCache = new Map();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatNum(num) {
  return Math.round(Number(num) || 0).toLocaleString('id-ID');
}

function formatRp(num) {
  const n = Math.round(Number(num) || 0);
  return `${n < 0 ? '-' : ''}Rp ${Math.abs(n).toLocaleString('id-ID')}`;
}

/* Smooth Rolling Number Helper */
function animateNumberValue(el, targetValue, formatter = formatNum, duration = 460) {
  if (!el) return;
  const target = Math.round(Number(targetValue) || 0);
  const key = el.id || Symbol();
  const prev = animatedNumCache.has(key) ? animatedNumCache.get(key) : target;

  if (prev === target) {
    el.textContent = formatter(target);
    return;
  }

  if (el._numRaf) cancelAnimationFrame(el._numRaf);
  const startTime = performance.now();

  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(prev + (target - prev) * eased);
    el.textContent = formatter(current);

    if (progress < 1) {
      el._numRaf = requestAnimationFrame(step);
    } else {
      el.textContent = formatter(target);
      animatedNumCache.set(key, target);
      el._numRaf = null;
    }
  };

  el._numRaf = requestAnimationFrame(step);
}

/* ==================== SPLASH SCREEN ==================== */
function dismissSplash() {
  const el = document.getElementById('splash-screen');
  if (el && !el.classList.contains('fade-out')) {
    el.classList.add('fade-out');
  }
}

setTimeout(dismissSplash, 1900);

/* ==================== GREETING & NAVIGATION ==================== */
function updateGreeting() {
  const h = new Date().getHours();
  let greet = 'Selamat pagi,';
  if (h >= 11 && h < 15) greet = 'Selamat siang,';
  else if (h >= 15 && h < 18) greet = 'Selamat sore,';
  else if (h >= 18 || h < 4) greet = 'Selamat malam,';

  document.getElementById('greeting-time').textContent = greet;
  const first = (state.profile.name || 'Rafi').trim().split(' ')[0];
  document.getElementById('greeting-name').textContent = `${first}!`;
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById(`tab-${tab}`);
  if (target) {
    void target.offsetWidth;
    target.classList.add('active');
  }

  document.querySelectorAll('.dock-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  const hBeranda = document.getElementById('header-beranda');
  const hSub = document.getElementById('header-subpage');
  const backBtn = document.getElementById('subpage-back-btn');

  if (tab === 'beranda') {
    hBeranda.classList.remove('hidden');
    hSub.classList.add('hidden');
  } else {
    hBeranda.classList.add('hidden');
    hSub.classList.remove('hidden');

    const titles = {
      secercah: 'Secercah Rupiah',
      transaksi: 'Jejak Finansial',
      konsul: 'Konsultan Keuangan',
      profil: 'Profil',
      keuangan: 'Keuangan & Tabungan',
      pinjaman: 'Pinjaman',
      report: 'Finansial Report'
    };
    document.getElementById('subpage-title').textContent = titles[tab] || 'Pinancial';
    const showBack = ['secercah', 'keuangan', 'pinjaman', 'report'].includes(tab);
    backBtn.classList.toggle('hidden', !showBack);
  }

  document.getElementById('scroll-viewport').scrollTo({ top: 0, behavior: 'smooth' });
  renderAll();
}

/* ==================== 02. BERANDA RENDERING ==================== */
function renderBeranda() {
  const y = state.selectedYear;
  const m = state.selectedMonth;
  document.getElementById('home-period-label').textContent = `${MONTHS_FULL[m]} ${y}`;

  const totalBalance = state.accounts.reduce((sum, acc) => sum + (state.balances[acc] || 0), 0);
  animateNumberValue(document.getElementById('home-total-balance'), totalBalance, formatNum);

  const monthTx = state.transactions.filter(t => {
    const d = new Date(t.date);
    return d.getFullYear() === y && d.getMonth() === m;
  });

  const monthIn = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const monthOut = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  animateNumberValue(document.getElementById('home-month-income'), monthIn, formatRp);
  animateNumberValue(document.getElementById('home-month-expense'), monthOut, formatRp);

  // Primary Account Card
  const primaryAcc = state.accounts[0] || 'BNI';
  document.getElementById('primary-acc-title').textContent = primaryAcc;
  animateNumberValue(document.getElementById('primary-acc-balance'), state.balances[primaryAcc] || 0, formatNum);

  // Secondary Accounts Pills
  const secList = state.accounts.slice(1);
  const secWrap = document.getElementById('home-secondary-accounts');
  secWrap.innerHTML = secList.map((acc, idx) => {
    const isLastTwoRow = secList.length % 3 === 2 && idx >= secList.length - 2;
    return `
      <div class="sec-acc-pill ${isLastTwoRow ? 'wide' : ''}" onclick="openSecercahRupiah('${acc}')">
        <span class="sec-acc-name">${acc}</span>
        <strong class="sec-acc-val">${formatRp(state.balances[acc] || 0)}</strong>
      </div>
    `;
  }).join('');

  renderDailyBudgets();
}

function renderDailyBudgets() {
  const dateStr = state.selectedDailyDate;
  const dObj = new Date(dateStr);
  document.getElementById('daily-budget-date-label').textContent =
    `${dObj.getDate()} ${MONTHS_SHORT[dObj.getMonth()]} ${dObj.getFullYear()}`;

  const dayExpenses = state.transactions.filter(t => t.type === 'expense' && t.date === dateStr);
  const spentByCat = {};
  dayExpenses.forEach(t => {
    spentByCat[t.category] = (spentByCat[t.category] || 0) + t.amount;
  });

  const listEl = document.getElementById('daily-budget-list');
  listEl.innerHTML = state.categories.map((cat, idx) => {
    const limit = Number(state.dailyBudgets[cat] || 0);
    const spent = spentByCat[cat] || 0;
    const isOver = limit > 0 && spent > limit;
    const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : (spent > 0 ? 100 : 0);
    const statusLabel = limit === 0 ? 'Tanpa Limit' : isOver ? 'Melebihi Budget' : 'Aman';
    const tagCls = isOver ? 'tag-over' : 'tag-safe';
    const barColor = isOver ? '#E11D48' : '#14B8A6';

    return `
      <div class="budget-item-row">
        <div class="budget-top-line">
          <strong>${cat}</strong>
          <span class="budget-status-tag ${tagCls}">${statusLabel}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" data-target-width="${pct}" style="width:0%; background:${barColor}; transition-delay:${idx * 35}ms"></div>
        </div>
        <div class="budget-foot-line">
          <span>Terpakai: ${formatRp(spent)}</span>
          <span>Limit/hari: ${limit > 0 ? formatRp(limit) : 'Belum diatur'}</span>
        </div>
      </div>
    `;
  }).join('');

  requestAnimationFrame(() => {
    listEl.querySelectorAll('.progress-fill').forEach(bar => {
      bar.style.width = `${bar.dataset.targetWidth}%`;
    });
  });
}

/* ==================== 02.1 SECERCAH RUPIAH ==================== */
function openSecercahRupiah(accName = 'ALL') {
  secercahFilterAccount = accName;
  switchTab('secercah');
}

function renderSecercahRupiah() {
  const grads = ['grad-olive', 'grad-emerald', 'grad-crimson', 'grad-ocean', 'grad-violet'];
  const container = document.getElementById('secercah-cards-container');

  container.innerHTML = state.accounts.map((acc, idx) => {
    const subtitle = idx === 0 ? 'Rekening Utama' : acc === 'Tabungan' || acc === 'Cash' ? 'Simpanan' : 'E-Wallet / Digital';
    return `
      <div class="account-gradient-card ${grads[idx % grads.length]}" onclick="openSecercahRupiah('${acc}')">
        <div>
          <span class="primary-card-sub">${subtitle}</span>
          <strong class="primary-card-title">${acc}</strong>
        </div>
        <div class="primary-card-bottom">
          <div class="primary-card-money">
            <span class="curr-sm">Rp</span>
            <span class="val-lg">${formatNum(state.balances[acc] || 0)}</span>
          </div>
          <div class="card-circles">
            <span class="circle-red"></span>
            <span class="circle-amber"></span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  const filtered = state.transactions
    .filter(t => secercahFilterAccount === 'ALL' || t.account === secercahFilterAccount || t.toAccount === secercahFilterAccount)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  document.getElementById('secercah-ledger-title').textContent =
    secercahFilterAccount === 'ALL' ? 'Mutasi Semua Akun' : `Mutasi Akun ${secercahFilterAccount}`;

  const ledger = document.getElementById('secercah-ledger-list');
  ledger.innerHTML = filtered.length
    ? filtered.map(t => buildTxRowHTML(t)).join('')
    : `<div class="empty-placeholder">Belum ada riwayat transaksi pada akun ini.</div>`;
}

/* ==================== 03. JEJAK FINANSIAL (TRANSAKSI) ==================== */
function populateTxFilters() {
  const accSel = document.getElementById('tx-filter-account');
  const catSel = document.getElementById('tx-filter-category');
  const mSel = document.getElementById('tx-filter-month');
  const ySel = document.getElementById('tx-filter-year');

  const currAcc = accSel.value || 'ALL';
  accSel.innerHTML = `<option value="ALL">Semua Akun</option>` +
    state.accounts.map(a => `<option value="${a}" ${a === currAcc ? 'selected' : ''}>${a}</option>`).join('');

  const currCat = catSel.value || 'ALL';
  catSel.innerHTML = `<option value="ALL">Semua Kategori</option>` +
    [...state.categories, 'Pindah Saldo', 'Pembayaran Pinjaman'].map(c => `<option value="${c}" ${c === currCat ? 'selected' : ''}>${c}</option>`).join('');

  if (mSel.options.length === 0) {
    mSel.innerHTML = `<option value="ALL">Semua Bulan</option>` +
      MONTHS_FULL.map((m, i) => `<option value="${i}" ${i === state.selectedMonth ? 'selected' : ''}>${m}</option>`).join('');
  }

  if (ySel.options.length === 0) {
    [2025, 2026, 2027].forEach(y => {
      ySel.innerHTML += `<option value="${y}" ${y === state.selectedYear ? 'selected' : ''}>${y}</option>`;
    });
  }
}

function toggleTxFilterPanel(mode) {
  document.getElementById('pill-mode-akun').classList.toggle('active', mode === 'akun');
  document.getElementById('pill-mode-kategori').classList.toggle('active', mode === 'kategori');
  if (mode === 'akun') document.getElementById('tx-filter-account').focus();
  else document.getElementById('tx-filter-category').focus();
}

function toggleTxFilterDrawer() {
  const box = document.getElementById('tx-filter-controls');
  box.classList.toggle('hidden');
}

function renderTransactions() {
  populateTxFilters();
  const accVal = document.getElementById('tx-filter-account').value;
  const catVal = document.getElementById('tx-filter-category').value;
  const mVal = document.getElementById('tx-filter-month').value;
  const yVal = Number(document.getElementById('tx-filter-year').value);

  renderTransaksiLineChart(yVal, mVal === 'ALL' ? state.selectedMonth : Number(mVal));

  const list = state.transactions
    .filter(t => {
      const d = new Date(t.date);
      if (d.getFullYear() !== yVal) return false;
      if (mVal !== 'ALL' && d.getMonth() !== Number(mVal)) return false;
      if (accVal !== 'ALL' && t.account !== accVal && t.toAccount !== accVal) return false;
      if (catVal !== 'ALL' && t.category !== catVal) return false;
      return true;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const container = document.getElementById('tx-clean-list');
  container.innerHTML = list.length
    ? list.map(t => buildTxRowHTML(t)).join('')
    : `<div class="empty-placeholder">Belum ada jejak finansial pada filter terpilih.</div>`;
}

function renderTransaksiLineChart(year, activeMonth) {
  const totals = MONTHS_SHORT.map((_, mIdx) =>
    state.transactions
      .filter(t => {
        const d = new Date(t.date);
        return t.type === 'expense' && d.getFullYear() === year && d.getMonth() === mIdx;
      })
      .reduce((s, t) => s + t.amount, 0)
  );

  const maxV = Math.max(...totals, 100000);
  const w = 340;
  const h = 115;
  const padX = 16;
  const padY = 16;

  const pts = totals.map((v, i) => ({
    x: padX + (i * (w - padX * 2)) / 11,
    y: h - padY - (v / maxV) * (h - padY * 2),
    idx: i
  }));

  const poly = pts.map(p => `${p.x},${p.y}`).join(' ');
  const active = pts[activeMonth] || pts[0];

  document.getElementById('transaksi-line-chart').innerHTML = `
    <svg viewBox="0 0 ${w} 142" width="100%" height="100%">
      <line x1="${padX}" y1="24" x2="${w - padX}" y2="24" stroke="rgba(255,255,255,0.08)" />
      <line x1="${padX}" y1="64" x2="${w - padX}" y2="64" stroke="rgba(255,255,255,0.08)" />
      <line x1="${padX}" y1="102" x2="${w - padX}" y2="102" stroke="rgba(255,255,255,0.08)" />
      <line x1="${active.x}" y1="${active.y}" x2="${active.x}" y2="108" stroke="rgba(255,255,255,0.35)" stroke-dasharray="3 3" />
      <polyline fill="none" stroke="#06B6D4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />
      ${pts.map(p => `
        <g style="cursor:pointer" onclick="selectMonthFromTxChart(${p.idx})">
          <circle cx="${p.x}" cy="${p.y}" r="${p.idx === activeMonth ? 5.5 : 3}" fill="${p.idx === activeMonth ? '#06B6D4' : '#232529'}" stroke="#06B6D4" stroke-width="2" />
          <text x="${p.x}" y="130" text-anchor="middle" fill="${p.idx === activeMonth ? '#FFFFFF' : '#9CA3AF'}" font-size="8.5" font-weight="${p.idx === activeMonth ? '700' : '500'}">${MONTHS_SHORT[p.idx]}</text>
        </g>
      `).join('')}
    </svg>
  `;
}

function selectMonthFromTxChart(mIdx) {
  document.getElementById('tx-filter-month').value = String(mIdx);
  renderTransactions();
}

function buildTxRowHTML(t) {
  const isIn = t.type === 'income';
  const isTrf = t.type === 'transfer';
  const prefix = isIn ? '+' : isTrf ? '⇄ ' : '−';
  const colorCls = isIn ? 'text-green' : isTrf ? 'text-teal' : '';
  const title = isTrf ? `${t.account} → ${t.toAccount}` : (t.note || t.category);

  return `
    <div class="clean-tx-row">
      <div class="tx-circle-badge">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      </div>
      <div class="tx-info-mid">
        <div class="tx-info-title">${title}</div>
        <div class="tx-info-sub">${t.category} • ${t.account} • ${t.date}</div>
      </div>
      <div class="tx-right-col">
        <div class="tx-val-main ${colorCls}">${prefix}${formatRp(t.amount)}</div>
        <div class="tx-mini-btns">
          <button type="button" onclick="editTransaction('${t.id}')">Edit</button>
          <button type="button" onclick="deleteTransaction('${t.id}')">Hapus</button>
        </div>
      </div>
    </div>
  `;
}

/* ==================== 04. KONSULTAN KEUANGAN ==================== */
function renderKonsultan() {
  const expenses = state.transactions.filter(t => t.type === 'expense');
  const uniqueMonths = Math.max(1, new Set(expenses.map(t => t.date.slice(0, 7))).size);
  const avgMonthlyExp = expenses.reduce((s, t) => s + t.amount, 0) / uniqueMonths;

  const activeLoans = state.loans.filter(l => !l.paid);
  const totalLoans = activeLoans.reduce((s, l) => s + l.amount, 0);

  document.getElementById('konsul-avg-expense').textContent = formatRp(avgMonthlyExp);
  document.getElementById('konsul-total-loans').textContent = formatRp(totalLoans);
  document.getElementById('konsul-mandatory-expense').textContent = formatRp(state.monthlyMandatory);

  const netMonthlyCapacity = state.monthlySalary - state.monthlyMandatory - avgMonthlyExp;
  document.getElementById('konsul-capacity-summary').innerHTML =
    `Sisa kapasitas arus kas bersih bulanan (Gaji − Wajib − Rata-rata Harian): <strong>${formatRp(netMonthlyCapacity)}</strong>`;

  const totalLiquid = state.accounts.reduce((s, a) => s + (state.balances[a] || 0), 0);
  const safeLiquid = totalLiquid - state.monthlyMandatory - totalLoans;

  const wrap = document.getElementById('consult-wishlist-results');
  wrap.innerHTML = state.consultHistory.map(item => {
    let headline = '';
    let detail = '';

    if (safeLiquid >= item.amount * 1.25) {
      headline = `Layak Dieksekusi Sekarang`;
      detail = `Setelah mengamankan pengeluaran wajib (${formatRp(state.monthlyMandatory)}) dan tagihan aktif (${formatRp(totalLoans)}), dana likuid bersihmu masih tersisa ${formatRp(safeLiquid)}. Pembelian ${item.name} sebesar ${formatRp(item.amount)} aman dilakukan tanpa mengganggu arus kas.`;
    } else if (netMonthlyCapacity > 0) {
      const gap = Math.max(item.amount, item.amount - Math.max(0, safeLiquid));
      const months = Math.max(1, Math.ceil(gap / (netMonthlyCapacity * 0.6)));
      const perMonth = Math.ceil(gap / months);
      const perDay = Math.ceil(perMonth / 30);
      headline = `Rekomendasi: Skema Tabung ${months} Bulan`;
      detail = `Dana likuid bersih saat ini belum aman untuk pembelian langsung. Dengan mengalokasikan 60% dari surplus bersih bulananmu, sisihkan <strong>${formatRp(perMonth)}/bulan</strong> (atau sekitar <strong>${formatRp(perDay)}/hari</strong>) selama <strong>${months} bulan</strong> agar terbeli tanpa mengorbankan pos wajib.`;
    } else {
      headline = `Tahan Pembelian & Evaluasi Pos Pengeluaran`;
      detail = `Gaji bulanan (${formatRp(state.monthlySalary)}) dikurangi pengeluaran wajib (${formatRp(state.monthlyMandatory)}) dan rata-rata pengeluaran (${formatRp(avgMonthlyExp)}) belum menyisakan ruang tabungan. Lengkapi nominal gaji di Profil atau tekan pos pengeluaran harian terlebih dahulu.`;
    }

    return `
      <div class="consult-verdict-card">
        <div class="verdict-top">
          <strong>${item.name} (${formatRp(item.amount)})</strong>
          <span class="budget-status-tag tag-safe">Sekali Bayar</span>
        </div>
        <div style="font-size:12px;font-weight:700;color:#2DD4BF;margin-bottom:4px">${headline}</div>
        <p class="verdict-body">${detail}</p>
      </div>
    `;
  }).join('');
}

function handleConsultWishlist(e) {
  e.preventDefault();
  const name = document.getElementById('consult-wl-name').value.trim();
  const amount = Number(document.getElementById('consult-wl-amount').value);
  state.consultHistory.unshift({ id: 'cw_' + Date.now(), name, amount });
  saveState();
  e.target.reset();
  renderKonsultan();
}

/* ==================== 05. KEUANGAN (TABUNGAN & WISHLIST BAR CHART) ==================== */
function renderKeuangan() {
  const tabunganAcc = state.balances['Tabungan'] || 0;
  const totalSavedGoals = state.wishlistGoals.reduce((s, g) => s + g.saved, 0);
  const grandSavings = tabunganAcc + totalSavedGoals;

  document.getElementById('keuangan-total-savings').textContent = formatRp(grandSavings);
  document.getElementById('keuangan-savings-breakdown').textContent =
    `Akun Tabungan: ${formatRp(tabunganAcc)} • Dana Wishlist Tersisih: ${formatRp(totalSavedGoals)}`;

  const chartEl = document.getElementById('keuangan-bar-chart');
  const cardsEl = document.getElementById('keuangan-wishlist-cards');

  if (state.wishlistGoals.length === 0) {
    chartEl.innerHTML = `<div class="empty-placeholder" style="width:100%">Belum ada target wishlist. Klik "+ Target" untuk memulai.</div>`;
    cardsEl.innerHTML = '';
    return;
  }

  const maxTarget = Math.max(...state.wishlistGoals.map(g => g.target), 100000);
  chartEl.innerHTML = state.wishlistGoals.map(g => {
    const hTarget = Math.max(12, Math.round((g.target / maxTarget) * 90));
    const hSaved = Math.max(6, Math.round((Math.min(g.saved, g.target) / maxTarget) * 90));
    return `
      <div class="goal-col">
        <div class="goal-bars-pair">
          <div class="bar-target" data-h="${hTarget}" style="height:6px" title="Target: ${formatRp(g.target)}"></div>
          <div class="bar-saved" data-h="${hSaved}" style="height:4px" title="Disisihkan: ${formatRp(g.saved)}"></div>
        </div>
        <span class="goal-col-lbl">${g.name}</span>
      </div>
    `;
  }).join('');

  requestAnimationFrame(() => {
    chartEl.querySelectorAll('.bar-target, .bar-saved').forEach(bar => {
      bar.style.height = `${bar.dataset.h}px`;
    });
  });

  cardsEl.innerHTML = state.wishlistGoals.map((g, idx) => {
    const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
    return `
      <div class="surface-card glass-surface">
        <div class="card-header-row">
          <div>
            <h3 class="card-title">${g.name}</h3>
            <p class="card-subtitle">Target: ${formatRp(g.target)} • Terkumpul: ${formatRp(g.saved)} (${pct}%)</p>
          </div>
          <button type="button" class="pill-action-btn liquid-tap" onclick="addSavedToGoal('${g.id}')">+ Sisihkan</button>
        </div>
        <div class="progress-track">
          <div class="progress-fill" data-target-width="${pct}" style="width:0%; background:#14B8A6; transition-delay:${idx * 40}ms"></div>
        </div>
      </div>
    `;
  }).join('');

  requestAnimationFrame(() => {
    cardsEl.querySelectorAll('.progress-fill').forEach(bar => {
      bar.style.width = `${bar.dataset.targetWidth}%`;
    });
  });
}

function openWishlistGoalModal() {
  document.getElementById('modal-wishlist-goal').classList.remove('hidden');
}

function saveWishlistGoal(e) {
  e.preventDefault();
  const name = document.getElementById('goal-wl-name').value.trim();
  const target = Number(document.getElementById('goal-wl-target').value);
  const saved = Number(document.getElementById('goal-wl-saved').value);
  state.wishlistGoals.push({ id: 'wg_' + Date.now(), name, target, saved });
  saveState();
  closeAllModals();
  renderKeuangan();
  showToast('Target wishlist disimpan');
}

function addSavedToGoal(goalId) {
  const goal = state.wishlistGoals.find(g => g.id === goalId);
  if (!goal) return;
  const addAmt = Number(prompt(`Tambah dana yang disisihkan untuk "${goal.name}" (Rp):`, '100000'));
  if (!addAmt || addAmt <= 0) return;
  goal.saved += addAmt;
  saveState();
  renderKeuangan();
  showToast(`Dana ${formatRp(addAmt)} disisihkan`);
}

/* ==================== 06. PINJAMAN ==================== */
function renderPinjaman() {
  const activeLoans = state.loans.filter(l => !l.paid);
  const totalActive = activeLoans.reduce((s, l) => s + l.amount, 0);
  document.getElementById('pinjaman-total-active').textContent = formatRp(totalActive);

  const sisaGaji = state.monthlySalary - totalActive;
  const insightEl = document.getElementById('pinjaman-next-month-insight');
  insightEl.innerHTML = `
    <div class="insight-title">Insight Proyeksi Bulan Depan</div>
    <p class="insight-desc">
      Tagihan pinjaman bulan depan: <strong>${formatRp(totalActive)}</strong>.
      Dikurangi dari gaji bulananmu (${formatRp(state.monthlySalary)}), sisa gaji bersihmu adalah
      <strong>${formatRp(sisaGaji)}</strong>.
    </p>
  `;

  const listEl = document.getElementById('pinjaman-platform-list');
  if (state.loans.length === 0) {
    listEl.innerHTML = `<div class="empty-placeholder">Belum ada catatan pinjaman. Klik "+ Tambah Pinjaman" di atas.</div>`;
    return;
  }

  listEl.innerHTML = state.loans.map(l => `
    <div class="surface-card glass-surface">
      <div class="card-header-row" style="margin-bottom:6px">
        <div>
          <h3 class="card-title">${l.platform} — ${l.note || 'Cicilan Bulanan'}</h3>
          <p class="card-subtitle">Tenggat tiap tanggal ${l.dueDay || 25} • Bayar via ${l.account}</p>
        </div>
        <strong class="${l.paid ? 'text-green' : 'text-red'}">${formatRp(l.amount)}</strong>
      </div>
      <div class="b-row-between" style="margin-top:8px">
        <span class="budget-status-tag ${l.paid ? 'tag-safe' : 'tag-over'}">${l.paid ? 'Lunas Bulan Ini' : 'Belum Dibayar'}</span>
        <button type="button" class="pill-action-btn liquid-tap" onclick="toggleLoanPaidStatus('${l.id}')">
          ${l.paid ? 'Batalkan Lunas' : 'Tandai Lunas'}
        </button>
      </div>
    </div>
  `).join('');
}

function toggleLoanPaidStatus(loanId) {
  const loan = state.loans.find(l => l.id === loanId);
  if (!loan) return;
  loan.paid = !loan.paid;

  if (loan.paid) {
    const tx = {
      id: 'tx_loan_' + loan.id,
      type: 'expense',
      amount: loan.amount,
      account: loan.account,
      category: 'Pembayaran Pinjaman',
      date: todayISO(),
      note: `Bayar ${loan.platform} (${loan.note || 'Cicilan'})`
    };
    state.transactions.push(tx);
    state.balances[loan.account] = (state.balances[loan.account] || 0) - loan.amount;
    showToast(`Pinjaman lunas! Saldo ${loan.account} terpotong`);
  } else {
    const idx = state.transactions.findIndex(t => t.id === 'tx_loan_' + loan.id);
    if (idx !== -1) {
      state.balances[loan.account] = (state.balances[loan.account] || 0) + state.transactions[idx].amount;
      state.transactions.splice(idx, 1);
    }
  }

  saveState();
  renderAll();
}

/* ==================== 07. FINANSIAL REPORT & EXPORT ==================== */
function renderReport() {
  const y = state.selectedYear;
  const m = state.selectedMonth;
  document.getElementById('report-period-subtitle').textContent = `Periode ${MONTHS_FULL[m]} ${y}`;
  document.getElementById('report-yearly-title').textContent = `Rekapitulasi Bulanan Tahun ${y}`;

  const monthTx = state.transactions.filter(t => {
    const d = new Date(t.date);
    return d.getFullYear() === y && d.getMonth() === m;
  });

  const totalIn = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalOut = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const net = totalIn - totalOut;
  const rate = totalIn > 0 ? Math.max(0, Math.round((net / totalIn) * 100)) : 0;

  document.getElementById('rep-total-in').textContent = formatRp(totalIn);
  document.getElementById('rep-total-out').textContent = formatRp(totalOut);
  document.getElementById('rep-net-flow').textContent = formatRp(net);
  document.getElementById('rep-saving-rate').textContent = `${rate}%`;

  const catTotals = {};
  monthTx.filter(t => t.type === 'expense').forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  const sorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  document.getElementById('report-category-table').innerHTML = sorted.length
    ? sorted.map(([cat, amt]) => {
        const pct = totalOut > 0 ? ((amt / totalOut) * 100).toFixed(1) : '0';
        return `<div class="rep-row"><span>${cat} (${pct}%)</span><strong>${formatRp(amt)}</strong></div>`;
      }).join('')
    : `<div class="empty-placeholder">Belum ada pengeluaran pada bulan ini.</div>`;

  document.getElementById('report-monthly-table').innerHTML = MONTHS_FULL.map((mName, idx) => {
    const mRows = state.transactions.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === y && d.getMonth() === idx;
    });
    const mIn = mRows.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const mOut = mRows.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return `
      <div class="rep-row">
        <span>${mName}</span>
        <span>Masuk: ${formatRp(mIn)} • Keluar: ${formatRp(mOut)}</span>
      </div>
    `;
  }).join('');
}

function exportReportExcel() {
  let tableHTML = `
    <table border="1">
      <tr><th colspan="6">LAPORAN KEUANGAN PINANCIAL — ${state.profile.name} (${state.selectedYear})</th></tr>
      <tr><th>Tanggal</th><th>Tipe</th><th>Kategori</th><th>Akun</th><th>Nominal</th><th>Catatan</th></tr>
  `;
  state.transactions.forEach(t => {
    tableHTML += `<tr><td>${t.date}</td><td>${t.type}</td><td>${t.category}</td><td>${t.account}</td><td>${t.amount}</td><td>${t.note || ''}</td></tr>`;
  });
  tableHTML += `</table>`;

  const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Pinancial-Report-${state.selectedYear}.xls`;
  a.click();
  showToast('File Excel (.xls) berhasil diunduh');
}

function exportReportPDF() {
  window.print();
}

/* ==================== PROFIL & SETTINGS ==================== */
function renderProfil() {
  document.getElementById('profile-main-name').textContent = state.profile.name;
  document.getElementById('profil-salary-val').textContent = formatRp(state.monthlySalary);
  document.getElementById('profil-mandatory-val').textContent = formatRp(state.monthlyMandatory);

  document.getElementById('profile-account-chips').innerHTML = state.accounts.map((acc, i) => `
    <span class="item-chip">${acc} ${i > 0 ? `<button type="button" onclick="removeAccountName(${i})">×</button>` : ''}</span>
  `).join('');

  document.getElementById('profile-category-chips').innerHTML = state.categories.map((cat, i) => `
    <span class="item-chip">${cat} <button type="button" onclick="removeCategoryName(${i})">×</button></span>
  `).join('');

  document.getElementById('profile-platform-chips').innerHTML = state.loanPlatforms.map((plat, i) => `
    <span class="item-chip">${plat} <button type="button" onclick="removeLoanPlatform(${i})">×</button></span>
  `).join('');
}

function addAccountName() {
  const inp = document.getElementById('new-account-input');
  const val = inp.value.trim();
  if (!val || state.accounts.includes(val)) return;
  state.accounts.push(val);
  state.balances[val] = 0;
  inp.value = '';
  saveState();
  renderAll();
}

function removeAccountName(idx) {
  if (idx === 0) return;
  const removed = state.accounts.splice(idx, 1)[0];
  delete state.balances[removed];
  saveState();
  renderAll();
}

function addCategoryName() {
  const inp = document.getElementById('new-category-input');
  const val = inp.value.trim();
  if (!val || state.categories.includes(val)) return;
  state.categories.push(val);
  state.dailyBudgets[val] = 0;
  inp.value = '';
  saveState();
  renderAll();
}

function removeCategoryName(idx) {
  if (state.categories.length <= 1) return;
  state.categories.splice(idx, 1);
  saveState();
  renderAll();
}

function addLoanPlatform() {
  const inp = document.getElementById('new-platform-input');
  const val = inp.value.trim();
  if (!val || state.loanPlatforms.includes(val)) return;
  state.loanPlatforms.push(val);
  inp.value = '';
  saveState();
  renderAll();
}

function removeLoanPlatform(idx) {
  if (state.loanPlatforms.length <= 1) return;
  state.loanPlatforms.splice(idx, 1);
  saveState();
  renderAll();
}

/* ==================== MODALS, QUICK ACTION (+) & CALENDAR ==================== */
function openQuickActionMenu() {
  document.getElementById('modal-quick-menu').classList.remove('hidden');
}

function openActionForm(mode, editTx = null) {
  closeAllModals();
  document.getElementById('form-mode').value = mode;
  document.getElementById('form-edit-id').value = editTx ? editTx.id : '';

  const titles = {
    income: editTx ? 'Edit Pemasukan' : 'Tambah Pemasukan',
    expense: editTx ? 'Edit Pengeluaran' : 'Catat Pengeluaran',
    transfer: editTx ? 'Edit Pindah Saldo' : 'Pindah Saldo Antar Akun',
    loan: 'Tambah Pinjaman Baru'
  };
  document.getElementById('form-modal-title').textContent = titles[mode];

  const accFrom = document.getElementById('form-account');
  const accTo = document.getElementById('form-account-to');
  const catSel = document.getElementById('form-category');
  const platSel = document.getElementById('form-loan-platform');

  accFrom.innerHTML = state.accounts.map(a => `<option value="${a}">${a}</option>`).join('');
  accTo.innerHTML = state.accounts.map(a => `<option value="${a}">${a}</option>`).join('');
  if (accTo.options.length > 1) accTo.selectedIndex = 1;

  catSel.innerHTML = mode === 'income'
    ? ['Gaji', 'Bonus / THR', 'Penyesuaian Saldo', 'Lainnya'].map(c => `<option value="${c}">${c}</option>`).join('')
    : state.categories.map(c => `<option value="${c}">${c}</option>`).join('');

  platSel.innerHTML = state.loanPlatforms.map(p => `<option value="${p}">${p}</option>`).join('');

  document.getElementById('group-account-to').classList.toggle('hidden', mode !== 'transfer');
  document.getElementById('group-category').classList.toggle('hidden', mode === 'transfer' || mode === 'loan');
  document.getElementById('group-loan-fields').classList.toggle('hidden', mode !== 'loan');
  document.getElementById('label-account-from').textContent =
    mode === 'transfer' ? 'Dari Akun' : mode === 'loan' ? 'Akun Pembayar' : 'Akun';

  document.getElementById('form-amount').value = editTx ? editTx.amount : '';
  document.getElementById('form-date').value = editTx ? editTx.date : todayISO();
  document.getElementById('form-note').value = editTx ? editTx.note : '';

  if (editTx) {
    accFrom.value = editTx.account;
    if (editTx.toAccount) accTo.value = editTx.toAccount;
    if (editTx.category) catSel.value = editTx.category;
  }

  document.getElementById('modal-action-form').classList.remove('hidden');
}

function applyBalanceDelta(tx, mult) {
  if (tx.type === 'income') {
    state.balances[tx.account] = (state.balances[tx.account] || 0) + tx.amount * mult;
  } else if (tx.type === 'expense') {
    state.balances[tx.account] = (state.balances[tx.account] || 0) - tx.amount * mult;
  } else if (tx.type === 'transfer') {
    state.balances[tx.account] = (state.balances[tx.account] || 0) - tx.amount * mult;
    state.balances[tx.toAccount] = (state.balances[tx.toAccount] || 0) + tx.amount * mult;
  }
}

function handleTxFormSubmit(e) {
  e.preventDefault();
  const mode = document.getElementById('form-mode').value;
  const editId = document.getElementById('form-edit-id').value;
  const amount = Number(document.getElementById('form-amount').value);
  const account = document.getElementById('form-account').value;
  const toAccount = document.getElementById('form-account-to').value;
  const category = document.getElementById('form-category').value;
  const date = document.getElementById('form-date').value;
  const note = document.getElementById('form-note').value.trim();

  if (mode === 'loan') {
    const platform = document.getElementById('form-loan-platform').value;
    const dueDay = Number(document.getElementById('form-loan-due-day').value) || 25;
    state.loans.push({
      id: 'loan_' + Date.now(),
      platform,
      amount,
      dueDay,
      account,
      date,
      note,
      paid: false
    });
    saveState();
    closeAllModals();
    renderAll();
    showToast('Pinjaman baru ditambahkan');
    return;
  }

  if (mode === 'transfer' && account === toAccount) {
    showToast('Akun asal & tujuan tidak boleh sama');
    return;
  }

  if (editId) {
    const idx = state.transactions.findIndex(t => t.id === editId);
    if (idx !== -1) {
      applyBalanceDelta(state.transactions[idx], -1);
      state.transactions[idx] = {
        ...state.transactions[idx],
        type: mode,
        amount,
        account,
        toAccount: mode === 'transfer' ? toAccount : '',
        category: mode === 'transfer' ? 'Pindah Saldo' : category,
        date,
        note
      };
      applyBalanceDelta(state.transactions[idx], 1);
    }
  } else {
    const tx = {
      id: 'tx_' + Date.now(),
      type: mode,
      amount,
      account,
      toAccount: mode === 'transfer' ? toAccount : '',
      category: mode === 'transfer' ? 'Pindah Saldo' : category,
      date,
      note
    };
    state.transactions.push(tx);
    applyBalanceDelta(tx, 1);
  }

  saveState();
  closeAllModals();
  renderAll();
  showToast('Catatan tersimpan');
}

function editTransaction(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (tx) openActionForm(tx.type, tx);
}

function deleteTransaction(id) {
  const idx = state.transactions.findIndex(t => t.id === id);
  if (idx === -1) return;
  applyBalanceDelta(state.transactions[idx], -1);
  state.transactions.splice(idx, 1);
  saveState();
  renderAll();
  showToast('Catatan dihapus');
}

/* Period Modal (Month & Year) */
function openPeriodModal() {
  const ySel = document.getElementById('period-year-select');
  ySel.innerHTML = [2025, 2026, 2027].map(y => `<option value="${y}" ${y === state.selectedYear ? 'selected' : ''}>${y}</option>`).join('');
  ySel.onchange = () => {
    state.selectedYear = Number(ySel.value);
    saveState();
    renderAll();
  };

  document.getElementById('period-month-grid').innerHTML = MONTHS_SHORT.map((m, idx) => `
    <button type="button" class="month-opt-btn ${idx === state.selectedMonth ? 'active' : ''}" onclick="choosePeriodMonth(${idx})">${m}</button>
  `).join('');

  document.getElementById('modal-period').classList.remove('hidden');
}

function choosePeriodMonth(mIdx) {
  state.selectedMonth = mIdx;
  saveState();
  closeAllModals();
  renderAll();
}

/* Daily Calendar Modal */
function openDailyCalendarModal() {
  const d = new Date(state.selectedDailyDate);
  state.calendarViewYear = d.getFullYear();
  state.calendarViewMonth = d.getMonth();
  renderCalendarGrid();
  document.getElementById('modal-daily-calendar').classList.remove('hidden');
}

function shiftCalendarMonth(delta) {
  const d = new Date(state.calendarViewYear, state.calendarViewMonth + delta, 1);
  state.calendarViewYear = d.getFullYear();
  state.calendarViewMonth = d.getMonth();
  renderCalendarGrid();
}

function renderCalendarGrid() {
  const y = state.calendarViewYear;
  const m = state.calendarViewMonth;
  document.getElementById('cal-popup-title').textContent = `${MONTHS_FULL[m]} ${y}`;

  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const txDates = new Set(state.transactions.map(t => t.date));

  let html = '';
  for (let i = 0; i < firstDay; i++) {
    html += `<div></div>`;
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isActive = iso === state.selectedDailyDate;
    const hasTx = txDates.has(iso);
    html += `<button type="button" class="cal-day-cell ${isActive ? 'active' : ''} ${hasTx ? 'has-tx' : ''}" onclick="selectDailyDate('${iso}')">${day}</button>`;
  }
  document.getElementById('cal-days-grid').innerHTML = html;
}

function selectDailyDate(iso) {
  state.selectedDailyDate = iso;
  saveState();
  closeAllModals();
  renderDailyBudgets();
}

/* Daily Budget Editor */
function openDailyBudgetEditor() {
  const wrap = document.getElementById('daily-budget-inputs');
  wrap.innerHTML = state.categories.map(cat => `
    <div>
      <label class="field-lbl">${cat} (Limit Harian Rp)</label>
      <input type="number" class="dark-input daily-limit-input" data-cat="${cat}" min="0" value="${state.dailyBudgets[cat] || 0}" />
    </div>
  `).join('');
  document.getElementById('modal-daily-budget-editor').classList.remove('hidden');
}

function saveDailyBudgets(e) {
  e.preventDefault();
  document.querySelectorAll('.daily-limit-input').forEach(inp => {
    state.dailyBudgets[inp.dataset.cat] = Number(inp.value) || 0;
  });
  saveState();
  closeAllModals();
  renderDailyBudgets();
  showToast('Limit budget harian disimpan');
}

/* Mandatory & Salary Modal */
function openMandatoryEditModal() {
  document.getElementById('input-monthly-salary').value = state.monthlySalary || 0;
  document.getElementById('input-monthly-mandatory').value = state.monthlyMandatory || 0;
  document.getElementById('modal-mandatory').classList.remove('hidden');
}

function saveMandatorySettings(e) {
  e.preventDefault();
  state.monthlySalary = Number(document.getElementById('input-monthly-salary').value) || 0;
  state.monthlyMandatory = Number(document.getElementById('input-monthly-mandatory').value) || 0;
  saveState();
  closeAllModals();
  renderAll();
  showToast('Gaji & pengeluaran wajib diperbarui');
}

/* Profile Name & Photo Modal */
function openProfileNamePhotoModal() {
  document.getElementById('input-profile-name').value = state.profile.name;
  document.getElementById('modal-profile-edit').classList.remove('hidden');
}

function saveProfileNamePhoto(e) {
  e.preventDefault();
  state.profile.name = document.getElementById('input-profile-name').value.trim();
  const fileInp = document.getElementById('input-profile-photo');
  if (fileInp.files && fileInp.files[0]) {
    const reader = new FileReader();
    reader.onload = ev => {
      state.profile.avatar = ev.target.result;
      applyAvatars();
      saveState();
      renderAll();
    };
    reader.readAsDataURL(fileInp.files[0]);
  }
  saveState();
  closeAllModals();
  renderAll();
  showToast('Profil diperbarui');
}

function applyAvatars() {
  ['header-avatar-img', 'profile-main-img'].forEach(id => {
    const el = document.getElementById(id);
    if (el && state.profile.avatar) {
      el.src = state.profile.avatar;
      el.style.display = 'block';
    }
  });
}

function resetAllDataToZero() {
  const keepProf = { ...state.profile };
  const keepAccs = [...state.accounts];
  const keepCats = [...state.categories];
  const keepPlats = [...state.loanPlatforms];
  state = defaultState();
  state.profile = keepProf;
  state.accounts = keepAccs;
  state.balances = Object.fromEntries(keepAccs.map(a => [a, 0]));
  state.categories = keepCats;
  state.loanPlatforms = keepPlats;
  saveState();
  renderAll();
  showToast('Seluruh saldo & transaksi di-reset ke Rp 0');
}

function closeAllModals(e) {
  if (e && e.target !== e.currentTarget) return;
  document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.add('hidden'));
}

function showToast(msg) {
  const el = document.getElementById('toast-banner');
  el.textContent = msg;
  el.classList.remove('hidden');
  void el.offsetWidth;
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = 'toastLiquidIn 380ms var(--ease-liquid) both';
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function renderAll() {
  updateGreeting();
  renderBeranda();
  renderSecercahRupiah();
  renderTransactions();
  renderKonsultan();
  renderProfil();
  renderKeuangan();
  renderPinjaman();
  renderReport();
}

// Init
applyAvatars();
renderAll();