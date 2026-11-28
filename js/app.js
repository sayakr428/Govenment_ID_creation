/* ID Card Maker – application logic */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const { T, fitAll, SIZE, H } = IDT;
  const Y = new Date().getFullYear();
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const addYears = (iso, n) => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); const t = new Date(y + n, m - 1, d); if (t.getMonth() !== m - 1) t.setDate(0); t.setDate(t.getDate() - 1); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
  const uid = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DISTRICTS = ['Dhalai', 'Gomati', 'Khowai', 'North Tripura', 'Sepahijala', 'South Tripura', 'Unakoti', 'West Tripura'];
  const DESIGNATIONS = ['District Magistrate & Collector', 'Additional District Magistrate', 'Sub-Divisional Magistrate', 'Deputy Collector', 'Block Development Officer', 'Office Superintendent', 'Section Officer', 'Head Clerk', 'Upper Division Clerk', 'Lower Division Clerk', 'Stenographer', 'Accountant', 'Revenue Inspector', 'Tehsildar', 'Assistant Engineer', 'Junior Engineer', 'Computer Assistant', 'Data Entry Operator', 'Driver', 'Multi-Tasking Staff (Group D)'];
  const DEPTS = ['Office of the District Magistrate & Collector', 'General Administration Department', 'Revenue Department', 'Rural Development Department', 'Education Department', 'Health & Family Welfare Department', 'Public Works Department', 'Food, Civil Supplies & Consumer Affairs', 'Panchayati Raj Department', 'Social Welfare & Social Education', 'Agriculture & Farmers Welfare', 'Finance Department', 'District Election Office', 'District Treasury Office'];

  const SECTIONS = [
    { title: 'ID card number', fields: [
      { k: 'cardNo', l: 'Card number', req: 1, t: 'cardno', full: 1 }] },
    { title: 'Personal details', fields: [
      { k: 'name', l: 'Full name', req: 1, t: 'text', full: 1, ph: 'e.g. Ramesh Debbarma' },
      { k: 'father', l: "Father's / Spouse's name", t: 'text', full: 1 },
      { k: 'gender', l: 'Gender', t: 'select', opts: ['Male', 'Female', 'Other'] },
      { k: 'blood', l: 'Blood group', req: 1, t: 'select', opts: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
      { k: 'dob', l: 'Date of birth', req: 1, t: 'date', yr: [Y - 14, 1940], full: 1 },
      { k: 'mobile', l: 'Mobile number', req: 1, t: 'tel', ph: '10-digit mobile' },
      { k: 'email', l: 'Email', t: 'email', ph: 'name@tripura.gov.in' },
      { k: 'emergency', l: 'Emergency contact (name & phone)', t: 'text', full: 1 },
      { k: 'address', l: 'Residential address', req: 1, t: 'area', full: 1 }] },
    { title: 'Official details', fields: [
      { k: 'empId', l: 'Employee ID', req: 1, t: 'text', ph: 'e.g. WT/DM/0457' },
      { k: 'district', l: 'District', t: 'select', opts: DISTRICTS },
      { k: 'designation', l: 'Designation', req: 1, t: 'combo', list: DESIGNATIONS, full: 1, ph: 'Pick from the list or type' },
      { k: 'dept', l: 'Department / Office', req: 1, t: 'combo', list: DEPTS, full: 1, ph: 'Pick from the list or type' },
      { k: 'doj', l: 'Date of joining', t: 'date', yr: [Y, 1960], full: 1 },
      { k: 'issue', l: 'Date of issue', req: 1, t: 'date', yr: [Y + 1, Y - 10], full: 1 },
      { k: 'expiry', l: 'Valid upto', req: 1, t: 'date', yr: [Y + 20, Y - 2], full: 1, quick: 1 }] }
  ];
  const FIELDS = SECTIONS.flatMap(s => s.fields);
  const DEF_CFG = { office: 'Office of the District Magistrate & Collector', district: 'West Tripura', auth: 'District Magistrate & Collector', addr: 'Office of the District Magistrate & Collector, Agartala, West Tripura - 799001', cardBase: `TRP/DA/${new Date().getFullYear()}`, cardCount: 150, valid: 5, authSign: '', emblem: '', logo: '' };

  /* ---------------- storage (IndexedDB with localStorage fallback) ---------------- */
  const store = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('trp-idcard-maker', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('emps', { keyPath: 'id' }); d.createObjectStore('kv'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
    const run = (name, mode, fn) => open().then(d => new Promise((res, rej) => {
      const tx = d.transaction(name, mode), req = fn(tx.objectStore(name));
      tx.oncomplete = () => res(req && req.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    }));
    const ls = {
      all: async () => Object.keys(localStorage).filter(k => k.startsWith('idcm:e:')).map(k => JSON.parse(localStorage[k])),
      put: async e => { localStorage['idcm:e:' + e.id] = JSON.stringify(e); }, del: async id => { localStorage.removeItem('idcm:e:' + id); },
      get: async k => (localStorage['idcm:k:' + k] ? JSON.parse(localStorage['idcm:k:' + k]) : undefined), set: async (k, v) => { localStorage['idcm:k:' + k] = JSON.stringify(v); }
    };
    const idb = {
      all: () => run('emps', 'readonly', s => s.getAll()), put: e => run('emps', 'readwrite', s => s.put(e)), del: id => run('emps', 'readwrite', s => s.delete(id)),
      get: k => run('kv', 'readonly', s => s.get(k)), set: (k, v) => run('kv', 'readwrite', s => s.put(v, k))
    };
    let impl = idb, kind = 'IndexedDB';
    return {
      async init() { try { await open(); } catch (x) { impl = ls; kind = 'local storage'; } },
      get kind() { return kind; },
      all: () => impl.all(), put: e => impl.put(e), del: id => impl.del(id), get: k => impl.get(k), set: (k, v) => impl.set(k, v)
    };
  })();

  /* ---------------- state ---------------- */
  let cfg = { ...DEF_CFG }, emps = [], cur = null, side = 'both';
  const sel = new Set();

  /* ---------------- helpers ---------------- */
  function toast(msg, cls = '') { const d = document.createElement('div'); d.className = cls; d.textContent = msg; $('#toast').appendChild(d); setTimeout(() => d.remove(), 3200); }
  function busy(on, t) { $('#busy').hidden = !on; if (t) $('#busy-t').textContent = t; }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const readFile = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  const loadImg = s => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read that image')); i.src = s; });
  async function processImage(file, { w, h, max, type = 'image/jpeg', q = 0.9 }) {
    if (!file.type.startsWith('image/')) throw new Error('Please choose an image file (JPG or PNG).');
    const img = await loadImg(await readFile(file)); const c = document.createElement('canvas'), x = c.getContext('2d');
    if (w && h) { // centre-crop to w:h
      let sw = img.width, sh = img.height; if (sw / sh > w / h) sw = sh * w / h; else sh = sw * h / w;
      c.width = w; c.height = h; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
    } else { const s = Math.min(1, max / Math.max(img.width, img.height)); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); x.drawImage(img, 0, 0, c.width, c.height); }
    return c.toDataURL(type, q);
  }
  const fileBase = e => `${(e.cardNo || 'id-card').replace(/[^\w-]+/g, '-')}_${(e.name || 'employee').trim().replace(/[^\w]+/g, '_')}`.replace(/_+$/, '');
  const cardBase = () => String(cfg.cardBase || '').trim().replace(/\/+$/, '');
  const cardCount = () => Math.max(1, Math.min(999, parseInt(cfg.cardCount) || 150));
  // The fixed part never changes; only the last 3 digits run 001..N.
  const series = () => Array.from({ length: cardCount() }, (_, i) => `${cardBase()}/${String(i + 1).padStart(3, '0')}`);
  function nextCardNo() { const used = new Set(emps.filter(e => !cur || e.id !== cur.id).map(e => e.cardNo)); return series().find(n => !used.has(n)) || ''; }

  /* ---------------- form building ---------------- */
  function dateHTML(f) {
    let ys = ''; const [a, b] = f.yr; for (let y = a; y >= b; y--) ys += `<option value="${y}">${y}</option>`;
    let ds = '<option value="">Day</option>'; for (let d = 1; d <= 31; d++) ds += `<option value="${d}">${d}</option>`;
    return `<div class="dsel" id="f_${f.k}"><select data-p="d" aria-label="Day">${ds}</select><select data-p="m" aria-label="Month"><option value="">Month</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select><select data-p="y" aria-label="Year"><option value="">Year</option>${ys}</select></div>`;
  }
  function fieldHTML(f) {
    let inp;
    if (f.t === 'select') inp = `<select id="f_${f.k}"><option value="">— Select —</option>${f.opts.map(o => `<option>${o}</option>`).join('')}</select>`;
    else if (f.t === 'area') inp = `<textarea id="f_${f.k}" rows="2" placeholder="${f.ph || ''}"></textarea>`;
    else if (f.t === 'date') inp = dateHTML(f) + (f.quick ? `<div class="quick"><button type="button" class="btn sm" data-yrs="1">+1 year</button><button type="button" class="btn sm" data-yrs="3">+3 years</button><button type="button" class="btn sm" data-yrs="5">+5 years</button><button type="button" class="btn sm" data-yrs="10">+10 years</button></div>` : '');
    else if (f.t === 'cardno') inp = `<div class="cbx" id="cbx"><input id="f_cardNo" autocomplete="off" spellcheck="false" placeholder="Search or type a card number, e.g. 045" role="combobox" aria-expanded="false" aria-controls="cbx-list"><button type="button" class="cbx-tog" tabindex="-1" aria-label="Show all card numbers">&#9662;</button><div class="cbx-list" id="cbx-list" role="listbox" hidden></div></div><small class="hint" id="cbx-hint"></small>`;
    else if (f.t === 'combo') inp = `<input id="f_${f.k}" list="dl_${f.k}" placeholder="${f.ph || ''}"><datalist id="dl_${f.k}">${f.list.map(o => `<option value="${H(o)}">`).join('')}</datalist>`;
    else inp = `<input id="f_${f.k}" type="${f.t}" placeholder="${f.ph || ''}" ${f.t === 'tel' ? 'inputmode="tel" maxlength="16"' : ''}>`;
    return `<div class="fld ${f.full ? 'full' : ''}" data-f="${f.k}"><span>${f.l}${f.req ? ' <span class="req">*</span>' : ''}</span>${inp}<span class="msg"></span></div>`;
  }
  $('#fields').innerHTML = SECTIONS.map(s => `<fieldset><legend>${s.title}</legend><div class="grid2">${s.fields.map(fieldHTML).join('')}</div></fieldset>`).join('');

  function fixDays(w) {
    const d = w.querySelector('[data-p=d]'), m = +w.querySelector('[data-p=m]').value, y = +w.querySelector('[data-p=y]').value || 2024;
    const max = m ? new Date(y, m, 0).getDate() : 31, keep = d.value;
    if (d.options.length - 1 !== max) { let h = '<option value="">Day</option>'; for (let i = 1; i <= max; i++) h += `<option value="${i}">${i}</option>`; d.innerHTML = h; d.value = keep && +keep <= max ? keep : (keep ? String(max) : ''); }
  }
  function getDate(k) { const w = $('#f_' + k), [d, m, y] = ['d', 'm', 'y'].map(p => w.querySelector(`[data-p=${p}]`).value); return d && m && y ? `${y}-${pad(m)}-${pad(d)}` : ''; }
  function dateParts(k) { const w = $('#f_' + k); return ['d', 'm', 'y'].map(p => w.querySelector(`[data-p=${p}]`).value).filter(Boolean).length; }
  function setDate(k, iso) {
    const w = $('#f_' + k), [y, m, d] = iso ? iso.split('-').map(Number) : ['', '', ''], ys = w.querySelector('[data-p=y]');
    if (y && ![...ys.options].some(o => o.value == y)) ys.insertAdjacentHTML('beforeend', `<option value="${y}">${y}</option>`);
    ys.value = y ? String(y) : ''; w.querySelector('[data-p=m]').value = m ? String(m) : ''; fixDays(w); w.querySelector('[data-p=d]').value = d ? String(d) : '';
  }
  const getVal = f => (f.t === 'date' ? getDate(f.k) : $('#f_' + f.k).value.trim());
  const setVal = (f, v) => (f.t === 'date' ? setDate(f.k, v || '') : ($('#f_' + f.k).value = v || ''));

  function formData() { const e = { ...cur }; FIELDS.forEach(f => (e[f.k] = getVal(f))); e.cardNo = normNo(e.cardNo); return e; }

  /* ---------------- validation ---------------- */
  function validate() {
    const errs = {}; const e = formData();
    FIELDS.forEach(f => {
      const v = e[f.k];
      if (f.t === 'date' && !v && dateParts(f.k)) errs[f.k] = 'Select day, month and year';
      else if (f.req && !v) errs[f.k] = 'Required';
    });
    const digits = (e.mobile || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    if (e.mobile && !/^[6-9]\d{9}$/.test(digits)) errs.mobile = 'Enter a valid 10-digit mobile number';
    if (e.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email)) errs.email = 'Enter a valid email address';
    if (e.dob && e.dob >= today()) errs.dob = 'Date of birth must be in the past';
    if (e.issue && e.expiry && e.expiry <= e.issue) errs.expiry = 'Must be after the date of issue';
    if (e.dob && e.doj && e.doj <= e.dob) errs.doj = 'Must be after the date of birth';
    if (e.cardNo) { const d2 = emps.find(x => (x.cardNo || '').toLowerCase() === e.cardNo.toLowerCase() && x.id !== cur.id); if (d2) errs.cardNo = `Already given to ${d2.name} (Emp ID ${d2.empId})`; }
    if (e.empId) { const dup = emps.find(x => (x.empId || "").toLowerCase() === e.empId.toLowerCase() && x.id !== cur.id); if (dup) errs.empId = `Already used by ${dup.name} (${dup.cardNo})`; }
    $$('.fld[data-f]').forEach(el => { const m = errs[el.dataset.f]; el.classList.toggle('bad', !!m); el.querySelector('.msg').textContent = m || ''; });
    $('#err-photo').textContent = cur.photo ? '' : 'A photograph is required.';
    $('#drop-photo').classList.toggle('over', !cur.photo);
    if (!cur.photo) errs.photo = 1;
    return Object.keys(errs);
  }
  const clearErrors = () => { $$('.fld.bad').forEach(el => { el.classList.remove('bad'); el.querySelector('.msg').textContent = ''; }); $('#err-photo').textContent = ''; $('#drop-photo').classList.remove('over'); };

  /* ---------------- rendering ---------------- */
  const cardHTML = (e, s) => IDT.get(e.template)[s](e, cfg);
  // Scaled preview box: the card renders at full size inside, scaled with CSS.
  function mini(e, s, width) {
    const t = IDT.get(e.template), [w, h] = SIZE[t.orient], k = width / w;
    const box = document.createElement('div'); box.className = 'mini'; box.style.width = Math.round(w * k) + 'px'; box.style.height = Math.round(h * k) + 'px';
    box.innerHTML = `<div class="inner" style="transform:scale(${k})">${cardHTML(e, s)}</div>`;
    return box;
  }
  function afterInsert(root) { root.querySelectorAll('.idc').forEach(fitAll); }

  function renderPreview() {
    const e = formData(); const pv = $('#pv'), t = IDT.get(e.template);
    const sides = side === 'both' ? ['front', 'back'] : [side];
    const avail = Math.max(260, pv.clientWidth - 36), gap = 18;
    let width = t.orient === 'p' ? Math.min(330, (avail - (sides.length - 1) * gap) / sides.length) : Math.min(520, avail);
    if (t.orient === 'l' && sides.length === 2 && avail >= 2 * 300 + gap) width = Math.min(520, (avail - gap) / 2);
    pv.innerHTML = '';
    sides.forEach(s => { const wrap = document.createElement('div'); wrap.innerHTML = `<div class="cap">${s.toUpperCase()}</div>`; wrap.appendChild(mini(e, s, width)); pv.appendChild(wrap); });
    afterInsert(pv);
    $('#cardno').textContent = e.cardNo;
  }
  function renderTemplates() {
    const e = formData();
    $('#tpl-list').innerHTML = '';
    Object.entries(T).forEach(([k, t]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tpl' + (k === cur.template ? ' on' : ''); b.dataset.tpl = k; b.title = t.desc;
      b.appendChild(mini({ ...e, template: k }, 'front', t.orient === 'p' ? 62 : 98));
      b.insertAdjacentHTML('beforeend', `<span>${t.name}</span><small>${t.orient === 'p' ? 'Portrait' : 'Landscape'}</small>`);
      $('#tpl-list').appendChild(b);
    });
    afterInsert($('#tpl-list'));
  }
  const refresh = debounce(() => { renderPreview(); renderTemplates(); if (document.querySelector('.fld.bad') || $('#err-photo').textContent) validate(); }, 120);

  /* ---------------- card-number dropdown (searchable, allows new values) ---------------- */
  let extraNos = []; // numbers added by hand that are outside the 001..N series
  const cbx = { inp: $('#f_cardNo'), list: $('#cbx-list'), opts: [], act: -1 };
  function normNo(q) { q = String(q || '').trim(); return /^\d{1,3}$/.test(q) ? `${cardBase()}/${q.padStart(3, '0')}` : q; }
  function rememberNo(n) { if (n && !series().includes(n) && !extraNos.includes(n)) { extraNos.push(n); store.set('extraNos', extraNos).catch(() => { }); } }
  function allNos() { const s = series(), inS = new Set(s); return [...s, ...[...new Set([...extraNos, ...emps.map(e => e.cardNo)])].filter(n => n && !inS.has(n)).sort()]; }
  const ownerOf = n => emps.find(e => e.cardNo === n && (!cur || e.id !== cur.id));
  function cbHint() {
    const used = new Set(emps.map(e => e.cardNo)), free = series().filter(n => !used.has(n)).length;
    $('#cbx-hint').textContent = `${cardCount()} numbers: ${cardBase()}/001 to ${cardBase()}/${String(cardCount()).padStart(3, '0')} (${free} available). Type to search, e.g. 045, or type a new number to add it.`;
  }
  function cbRender(filter) {
    const q = filter.trim(), ql = q.toLowerCase(), want = normNo(q), all = allNos();
    cbx.opts = all.filter(n => !ql || n.toLowerCase().includes(ql) || n === want).map(n => ({ no: n, own: ownerOf(n) }));
    if (q && !all.some(n => n.toLowerCase() === want.toLowerCase())) cbx.opts.unshift({ no: want, add: 1 });
    const curV = cbx.inp.value.trim();
    cbx.act = cbx.opts.findIndex(o => o.no === curV && !o.own);
    if (cbx.act < 0 && q) cbx.act = cbx.opts.findIndex(o => !o.own);
    cbx.list.innerHTML = cbx.opts.length ? cbx.opts.map((o, i) => `<div class="cbx-opt${o.own ? ' used' : ''}${o.add ? ' add' : ''}${o.no === curV ? ' sel' : ''}${i === cbx.act ? ' act' : ''}" data-i="${i}" role="option" aria-disabled="${!!o.own}"><b>${o.add ? '+ Add \u201c' + H(o.no) + '\u201d' : H(o.no)}</b><span>${o.add ? 'new card number' : o.own ? 'Given to ' + H(o.own.name) : o.no === curV ? 'Selected' : 'Available'}</span></div>`).join('')
      : '<div class="cbx-none">No matching card number</div>';
    const a = cbx.list.querySelector('.act') || cbx.list.querySelector('.sel'); if (a) a.scrollIntoView({ block: 'nearest' });
  }
  function cbOpen(filter = '') { cbRender(filter); cbx.list.hidden = false; cbx.inp.setAttribute('aria-expanded', 'true'); }
  function cbClose() { cbx.list.hidden = true; cbx.inp.setAttribute('aria-expanded', 'false'); }
  function cbPick(i) {
    const o = cbx.opts[i]; if (!o || o.own) return;
    cbx.inp.value = o.no; if (o.add) { rememberNo(o.no); toast(`Card number ${o.no} added`, 'ok'); }
    cbClose(); refresh(); cbHint();
  }
  function cbMove(d) {
    const ok = cbx.opts.map((o, i) => (o.own ? -1 : i)).filter(i => i >= 0); if (!ok.length) return;
    let k = ok.indexOf(cbx.act); k = k < 0 ? (d > 0 ? 0 : ok.length - 1) : (k + d + ok.length) % ok.length; cbx.act = ok[k];
    cbx.list.querySelectorAll('.cbx-opt').forEach(el => el.classList.toggle('act', +el.dataset.i === cbx.act));
    const a = cbx.list.querySelector('.act'); if (a) a.scrollIntoView({ block: 'nearest' });
  }
  cbx.inp.addEventListener('focus', () => cbOpen(''));
  cbx.inp.addEventListener('input', () => cbOpen(cbx.inp.value));
  cbx.inp.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (cbx.list.hidden) cbOpen(''); cbMove(ev.key === 'ArrowDown' ? 1 : -1); }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (!cbx.list.hidden && cbx.act >= 0) cbPick(cbx.act); else { cbx.inp.value = normNo(cbx.inp.value); cbClose(); refresh(); } }
    else if (ev.key === 'Escape') cbClose();
  });
  cbx.inp.addEventListener('blur', () => { cbClose(); const v = normNo(cbx.inp.value); if (v !== cbx.inp.value) { cbx.inp.value = v; refresh(); } });
  $('.cbx-tog').addEventListener('mousedown', ev => { ev.preventDefault(); if (cbx.list.hidden) { cbx.inp.focus(); cbOpen(''); } else cbClose(); });
  cbx.list.addEventListener('mousedown', ev => { ev.preventDefault(); const o = ev.target.closest('.cbx-opt'); if (o) cbPick(+o.dataset.i); });
  document.addEventListener('mousedown', ev => { if (!ev.target.closest('#cbx')) cbClose(); });

  /* ---------------- form actions ---------------- */
  function fill(e) {
    clearErrors();
    cur = e ? { ...e } : { id: null, photo: '', sign: '', cardNo: '', template: (cur && cur.template) || 'gov-red' };
    FIELDS.forEach(f => setVal(f, e ? e[f.k] : ''));
    if (!e) { $('#f_cardNo').value = nextCardNo(); setDate('issue', today()); setDate('expiry', addYears(today(), +cfg.valid || 5)); $('#f_district').value = cfg.district || ''; }
    $('#form-title').textContent = e ? `Editing: ${e.name}` : 'New ID card';
    $('#btn-save').textContent = e ? 'Update card' : 'Save card';
    showImg('#pv-photo', cur.photo); showImg('#pv-sign', cur.sign);
    renderPreview(); renderTemplates();
  }
  function showImg(sel, src) { const i = $(sel); i.hidden = !src; if (src) i.src = src; else i.removeAttribute('src'); }

  $('#fields').addEventListener('change', ev => { const w = ev.target.closest('.dsel'); if (w && ev.target.dataset.p !== 'd') fixDays(w); refresh(); });
  $('#fields').addEventListener('input', refresh);
  $('#fields').addEventListener('click', ev => {
    const b = ev.target.closest('[data-yrs]'); if (!b) return;
    const base = getDate('issue') || today(); setDate('expiry', addYears(base, +b.dataset.yrs)); refresh();
  });
  $('#f_issue').addEventListener('change', () => { if (!cur.id && getDate('issue')) setDate('expiry', addYears(getDate('issue'), +cfg.valid || 5)); });

  async function onUpload(input, key, opts, imgSel) {
    const f = input.files[0]; input.value = ''; if (!f) return;
    try { cur[key] = await processImage(f, opts); showImg(imgSel, cur[key]); if (key === 'photo') $('#err-photo').textContent = '', $('#drop-photo').classList.remove('over'); refresh(); }
    catch (x) { toast(x.message, 'bad'); }
  }
  $('#in-photo').addEventListener('change', e => onUpload(e.target, 'photo', { w: 480, h: 600, type: 'image/jpeg', q: 0.9 }, '#pv-photo'));
  $('#in-sign').addEventListener('change', e => onUpload(e.target, 'sign', { max: 600, type: 'image/png' }, '#pv-sign'));
  $('#rm-photo').onclick = () => { cur.photo = ''; showImg('#pv-photo', ''); refresh(); };
  $('#rm-sign').onclick = () => { cur.sign = ''; showImg('#pv-sign', ''); refresh(); };
  ['#drop-photo', '#drop-sign'].forEach(s => { const d = $(s); d.addEventListener('dragover', () => d.classList.add('over')); ['dragleave', 'drop'].forEach(ev => d.addEventListener(ev, () => d.classList.remove('over'))); });

  $('#tpl-list').addEventListener('click', ev => { const b = ev.target.closest('[data-tpl]'); if (!b) return; cur.template = b.dataset.tpl; renderPreview(); $$('.tpl').forEach(x => x.classList.toggle('on', x === b)); });
  $('#pv-side').addEventListener('click', ev => { const b = ev.target.closest('[data-s]'); if (!b) return; side = b.dataset.s; $$('#pv-side button').forEach(x => x.classList.toggle('on', x === b)); renderPreview(); });
  window.addEventListener('resize', debounce(renderPreview, 150));

  $('#form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const bad = validate();
    if (bad.length) { toast('Please fix the highlighted fields.', 'bad'); const first = document.querySelector('.fld.bad') || $('#drop-photo'); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const e = formData(); const isNew = !e.id;
    if (isNew) { e.id = uid(); e.created = new Date().toISOString(); }
    e.cardNo = normNo(e.cardNo); rememberNo(e.cardNo);
    e.updated = new Date().toISOString();
    try { await store.put(e); } catch (x) { toast('Could not save: ' + x.message, 'bad'); return; }
    await loadEmps();
    toast(`${isNew ? 'Saved' : 'Updated'}: ${e.name} · ${e.cardNo}`, 'ok');
    fill(null); go('saved');
  });
  $('#btn-new').onclick = () => fill(null);

  /* ---------------- export ---------------- */
  const SCALE = 2; // 20 px per mm ≈ 508 DPI
  async function cardCanvas(e, s, bg) {
    const host = $('#render-host'); host.innerHTML = cardHTML(e, s); const el = host.firstElementChild;
    await Promise.all([...el.querySelectorAll('img')].map(i => (i.complete ? (i.decode ? i.decode().catch(() => { }) : 0) : new Promise(r => { i.onload = i.onerror = r; }))));
    fitAll(el);
    const cv = await htmlToImage.toCanvas(el, { pixelRatio: SCALE, skipFonts: true, cacheBust: false, backgroundColor: bg || undefined });
    host.innerHTML = '';
    return cv;
  }
  const toBlob = (cv, type, q) => new Promise(r => cv.toBlob(r, type, q));
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function combine(f, b, orient, bg) {
    const gap = 60 * SCALE / 2, c = document.createElement('canvas');
    if (orient === 'p') { c.width = f.width + b.width + gap; c.height = Math.max(f.height, b.height); } else { c.width = Math.max(f.width, b.width); c.height = f.height + b.height + gap; }
    const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
    x.drawImage(f, 0, 0); orient === 'p' ? x.drawImage(b, f.width + gap, 0) : x.drawImage(b, 0, f.height + gap);
    return c;
  }
  async function imageFiles(e, fmt, mode) {
    const type = fmt === 'png' ? 'image/png' : 'image/jpeg', bg = fmt === 'png' ? null : '#ffffff', ext = fmt === 'png' ? 'png' : 'jpg', q = 0.95, base = fileBase(e);
    const out = [];
    if (mode === 'front' || mode === 'back') out.push([`${base}_${mode}.${ext}`, await toBlob(await cardCanvas(e, mode, bg), type, q)]);
    else {
      const f = await cardCanvas(e, 'front', bg), b = await cardCanvas(e, 'back', bg);
      if (mode === 'separate') { out.push([`${base}_front.${ext}`, await toBlob(f, type, q)], [`${base}_back.${ext}`, await toBlob(b, type, q)]); }
      else out.push([`${base}.${ext}`, await toBlob(combine(f, b, IDT.get(e.template).orient, bg), type, q)]);
    }
    return out;
  }
  const MM = { p: [54, 85.6], l: [85.6, 54] };
  async function pdfCard(e) {
    const o = IDT.get(e.template).orient, [w, h] = MM[o];
    const doc = new jspdf.jsPDF({ orientation: o === 'p' ? 'portrait' : 'landscape', unit: 'mm', format: [w, h], compress: true });
    doc.setProperties({ title: `ID Card - ${e.name} (${e.cardNo})`, author: cfg.office, creator: 'ID Card Maker - Government of Tripura' });
    for (const [i, s] of ['front', 'back'].entries()) {
      if (i) doc.addPage([w, h], o === 'p' ? 'portrait' : 'landscape');
      doc.addImage((await cardCanvas(e, s, '#ffffff')).toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, w, h, undefined, 'FAST');
    }
    return doc.output('blob');
  }
  async function pdfSheet(list, onStep) {
    const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }); const PW = 210, PH = 297, gap = 8, top = 16;
    doc.setProperties({ title: 'ID cards - print sheet', author: cfg.office, creator: 'ID Card Maker - Government of Tripura' });
    let y = top, page = 1;
    const header = () => { doc.setFontSize(8); doc.setTextColor(90); doc.text(`Government of Tripura - ${cfg.office} - ID card print sheet (front | back). Cut along the crop marks.   Page ${page}`, PW / 2, 9, { align: 'center' }); };
    const marks = (x, yy, w, h) => { doc.setDrawColor(150); doc.setLineWidth(0.1); const L = 3, d = 1;
      [[x, yy], [x + w, yy], [x, yy + h], [x + w, yy + h]].forEach(([cx, cy]) => { const sx = cx === x ? -1 : 1, sy = cy === yy ? -1 : 1;
        doc.line(cx + sx * d, cy, cx + sx * (d + L), cy); doc.line(cx, cy + sy * d, cx, cy + sy * (d + L)); }); };
    header();
    for (const [i, e] of list.entries()) {
      onStep && onStep(i + 1, list.length);
      const o = IDT.get(e.template).orient, [w, h] = MM[o];
      if (y + h > PH - 8) { doc.addPage(); page++; y = top; header(); }
      const x0 = (PW - (2 * w + 10)) / 2;
      const f = await cardCanvas(e, 'front', '#ffffff'), b = await cardCanvas(e, 'back', '#ffffff');
      doc.addImage(f.toDataURL('image/jpeg', 0.93), 'JPEG', x0, y, w, h, undefined, 'FAST'); marks(x0, y, w, h);
      doc.addImage(b.toDataURL('image/jpeg', 0.93), 'JPEG', x0 + w + 10, y, w, h, undefined, 'FAST'); marks(x0 + w + 10, y, w, h);
      y += h + gap;
    }
    return doc.output('blob');
  }
  async function download(e, kind, opts = {}) {
    busy(true, 'Preparing ' + kind.toUpperCase() + '…');
    try {
      if (kind === 'pdf') {
        const layout = opts.pdf || 'card';
        save(layout === 'a4' ? await pdfSheet([e]) : await pdfCard(e), `${fileBase(e)}${layout === 'a4' ? '_A4' : ''}.pdf`);
      } else { for (const [n, b] of await imageFiles(e, kind, opts.side || 'both')) save(b, n); }
      toast('Download ready: ' + kind.toUpperCase(), 'ok');
    } catch (x) { console.error(x); toast('Export failed: ' + (x.message || x), 'bad'); }
    finally { busy(false); }
  }
  $$('[data-dl]').forEach(b => b.addEventListener('click', () => {
    const e = formData();
    if (!e.name) toast('Tip: the card is still mostly empty.', '');
    download(e, b.dataset.dl, { side: $('#dl-side').value, pdf: $('#dl-pdf').value });
  }));

  /* ---------------- saved list ---------------- */
  async function loadEmps() { emps = (await store.all()).sort((a, b) => (a.cardNo || '').localeCompare(b.cardNo || '')); $('#cnt').textContent = emps.length; renderList(); cbHint(); }
  function renderList() {
    const q = $('#q').value.toLowerCase().trim();
    const L = emps.filter(e => !q || [e.name, e.empId, e.cardNo, e.designation, e.dept, e.district].join(' ').toLowerCase().includes(q));
    const list = $('#list'); list.innerHTML = '';
    if (!L.length) list.innerHTML = `<div class="empty">${emps.length ? 'No cards match your search.' : 'No saved cards yet. Create one in the “Create / Edit card” tab.'}</div>`;
    L.forEach(e => {
      const t = IDT.get(e.template), row = document.createElement('div'); row.className = 'item' + (sel.has(e.id) ? ' sel' : ''); row.dataset.id = e.id;
      row.innerHTML = `<input type="checkbox" data-sel ${sel.has(e.id) ? 'checked' : ''} aria-label="Select ${H(e.name)}">`;
      row.appendChild(mini(e, 'front', t.orient === 'p' ? 56 : 90));
      row.insertAdjacentHTML('beforeend', `<div class="in"><b>${H(e.name)}</b><div>${H(e.designation)} · ${H(e.dept)}</div><div>Emp ID ${H(e.empId)} · Card ${H(e.cardNo)} · ${H(t.name)} · valid to ${IDT.fd(e.expiry)}</div></div>
        <div class="acts"><button class="btn sm" data-act="edit">Edit</button><button class="btn sm" data-act="pdf">PDF</button><button class="btn sm" data-act="png">PNG</button><button class="btn sm" data-act="jpeg">JPEG</button><button class="btn sm" data-act="dup">Duplicate</button><button class="btn sm dng" data-act="del">Delete</button></div>`);
      list.appendChild(row);
    });
    afterInsert(list);
    $('#store-note').textContent = `${emps.length} card(s) stored in this browser (${store.kind}). Export a backup to move them to another computer.`;
  }
  $('#q').addEventListener('input', renderList);
  $('#list').addEventListener('change', ev => { if (!ev.target.matches('[data-sel]')) return; const id = ev.target.closest('.item').dataset.id; ev.target.checked ? sel.add(id) : sel.delete(id); ev.target.closest('.item').classList.toggle('sel', ev.target.checked); });
  $('#list').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-act]'); if (!b) return; const e = emps.find(x => x.id === b.closest('.item').dataset.id); if (!e) return;
    const a = b.dataset.act;
    if (a === 'edit') { fill(e); go('create'); window.scrollTo(0, 0); }
    else if (a === 'dup') { fill(null); const c = { ...e, id: null, cardNo: nextCardNo(), empId: '' }; cur = { ...cur, ...c, id: null }; FIELDS.forEach(f => setVal(f, c[f.k])); showImg('#pv-photo', cur.photo); showImg('#pv-sign', cur.sign); renderPreview(); renderTemplates(); go('create'); toast('Copied into a new card – enter a new Employee ID.'); }
    else if (a === 'del') { if (!confirm(`Delete the card for ${e.name} (${e.cardNo})? This cannot be undone.`)) return; await store.del(e.id); sel.delete(e.id); await loadEmps(); toast('Deleted'); }
    else download(e, a, { side: $('#dl-side').value, pdf: $('#dl-pdf').value });
  });
  $('#sel-all').onclick = () => { emps.forEach(e => sel.add(e.id)); renderList(); };
  $('#sel-none').onclick = () => { sel.clear(); renderList(); };
  const chosen = () => emps.filter(e => sel.has(e.id));
  $('#bulk-pdf').onclick = async () => {
    const L = chosen(); if (!L.length) return toast('Select at least one card first.', 'bad');
    busy(true, 'Building print sheet…');
    try { save(await pdfSheet(L, (i, n) => busy(true, `Rendering card ${i} of ${n}…`)), `ID-cards_print-sheet_${today()}.pdf`); toast('Print sheet ready', 'ok'); }
    catch (x) { console.error(x); toast('Export failed: ' + x.message, 'bad'); } finally { busy(false); }
  };
  $('#bulk-zip').onclick = async () => {
    const L = chosen(); if (!L.length) return toast('Select at least one card first.', 'bad');
    const fmt = $('#bulk-fmt').value, zip = new JSZip();
    busy(true, 'Building ZIP…');
    try {
      for (const [i, e] of L.entries()) { busy(true, `Rendering card ${i + 1} of ${L.length}…`); for (const [n, b] of await imageFiles(e, fmt, 'separate')) zip.file(n, b); }
      save(await zip.generateAsync({ type: 'blob' }), `ID-cards_${fmt}_${today()}.zip`); toast('ZIP ready', 'ok');
    } catch (x) { console.error(x); toast('Export failed: ' + x.message, 'bad'); } finally { busy(false); }
  };
  $('#backup').onclick = () => save(new Blob([JSON.stringify({ app: 'trp-idcard-maker', version: 1, exported: new Date().toISOString(), settings: cfg, extraNos, employees: emps }, null, 1)], { type: 'application/json' }), `id-card-backup_${today()}.json`);
  $('#restore').addEventListener('change', async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); if (!Array.isArray(d.employees)) throw new Error('Not a backup file from this app.');
      if (!confirm(`Import ${d.employees.length} card(s)${d.settings ? ' and office settings' : ''}? Cards with the same internal ID will be replaced.`)) return;
      for (const e of d.employees) if (e && e.id) await store.put(e);
      if (Array.isArray(d.extraNos)) d.extraNos.forEach(rememberNo);
      if (d.settings) { cfg = { ...DEF_CFG, ...d.settings }; await store.set('cfg', cfg); applyCfg(); }
      await loadEmps(); toast(`Imported ${d.employees.length} card(s)`, 'ok');
    } catch (x) { toast('Import failed: ' + x.message, 'bad'); }
  });

  /* ---------------- settings ---------------- */
  $('#c_district').innerHTML = '<option value="">— None —</option>' + DISTRICTS.map(d => `<option>${d}</option>`).join('');
  $('#c_valid').innerHTML = [1, 2, 3, 4, 5, 10].map(n => `<option value="${n}">${n} year${n > 1 ? 's' : ''}</option>`).join('');
  const CF = ['office', 'district', 'auth', 'cardBase', 'cardCount', 'addr', 'valid'];
  function applyCfg() {
    CF.forEach(k => ($('#c_' + (k === 'valid' ? 'valid' : k)).value = cfg[k] ?? ''));
    showImg('#pv-auth', cfg.authSign); $('#pv-em').src = cfg.emblem || LOGOS.emblem; $('#pv-tr').src = cfg.logo || LOGOS.tripura;
    $('#hdr-em').src = cfg.emblem || LOGOS.emblem; $('#hdr-tr').src = cfg.logo || LOGOS.tripura; $('#hdr-office').textContent = `${cfg.office} · Government of Tripura`;
  }
  async function saveCfg(msg) { await store.set('cfg', cfg); applyCfg(); if (cur && !cur.id) $('#f_cardNo').value = nextCardNo(); cbHint(); renderPreview(); renderTemplates(); renderList(); if (msg) toast(msg, 'ok'); }
  $('#c_save').onclick = () => { CF.forEach(k => (cfg[k] = $('#c_' + k).value.trim())); cfg.valid = +cfg.valid || 5; cfg.cardCount = cardCount(); cfg.cardBase = cardBase() || DEF_CFG.cardBase; saveCfg('Settings saved'); };
  const imgSetting = (inp, key, opts) => $(inp).addEventListener('change', async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; try { cfg[key] = await processImage(f, opts); saveCfg('Image updated'); } catch (x) { toast(x.message, 'bad'); } });
  imgSetting('#c_authsign', 'authSign', { max: 600, type: 'image/png' });
  imgSetting('#c_emblem', 'emblem', { max: 500, type: 'image/png' });
  imgSetting('#c_logo', 'logo', { max: 500, type: 'image/png' });
  $('#rm-auth').onclick = () => { cfg.authSign = ''; saveCfg('Signature removed'); };
  $('#rs-em').onclick = () => { cfg.emblem = ''; saveCfg('Using built-in emblem'); };
  $('#rs-tr').onclick = () => { cfg.logo = ''; saveCfg('Using built-in logo'); };

  /* ---------------- tabs ---------------- */
  function go(t) { $$('section').forEach(s => s.classList.toggle('on', s.id === t)); $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); if (t === 'create') renderPreview(); }
  $$('.tabs button').forEach(b => (b.onclick = () => go(b.dataset.tab)));

  /* ---------------- start ---------------- */
  (async () => {
    await store.init();
    try { const c = await store.get('cfg'); if (c) cfg = { ...DEF_CFG, ...c }; } catch (x) { }
    try { extraNos = (await store.get('extraNos')) || []; } catch (x) { }
    applyCfg();
    await loadEmps();
    fill(null);
    window.__idcm = { store, get emps() { return emps; } }; // for automated tests
  })();
})();
