/* ID card templates. Each template returns HTML for the front and back of a card.
   e = employee record, c = office settings. Layout units: 10 px = 1 mm. */
(function () {
  const H = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => { if (!d) return '—'; const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}`; };
  const V = x => (x ? H(x) : '—');
  const src = s => H(s); // data URLs only
  const GOV = 'GOVERNMENT OF TRIPURA';

  if (window.qrcode && qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const logo = (c, k) => `<img class="logo" src="${src(k === 'emblem' ? (c.emblem || LOGOS.emblem) : (c.logo || LOGOS.tripura))}" alt="">`;
  const PH = '<svg class="ph0" viewBox="0 0 100 120" preserveAspectRatio="xMidYMid slice"><rect width="100" height="120" fill="#dfe3ea"/><circle cx="50" cy="46" r="21" fill="#b6bdc9"/><path d="M8 122c0-27 19-44 42-44s42 17 42 44z" fill="#b6bdc9"/></svg>';
  const photo = e => (e.photo ? `<img class="ph" src="${src(e.photo)}" alt="">` : PH);
  const district = (e, c) => (e.district || c.district) ? `${H(e.district || c.district)} District` : '';

  function qr(e) {
    const text = [`GOVT. OF TRIPURA - EMPLOYEE ID`, `Card No: ${e.cardNo || ''}`, `Name: ${e.name || ''}`, `Emp ID: ${e.empId || ''}`,
      `Designation: ${e.designation || ''}`, `Dept: ${e.dept || ''}`, `Blood Group: ${e.blood || ''}`, `Valid Upto: ${fd(e.expiry)}`].join('\n');
    try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
    catch (x) { return ''; }
  }
  const notes = c => `<div class="notes"><p>This card is the property of the Government of Tripura and must be produced on demand.</p><p>Transfer or misuse is a punishable offence. Report loss immediately.</p><p>If found, please return to: ${H(c.addr)}</p></div>`;
  const sigs = (e, c, withQr = true) => `<div class="sigs">${withQr ? `<div class="qr">${qr(e)}</div>` : ''}
    <div class="sg"><div class="si">${e.sign ? `<img src="${src(e.sign)}" alt="">` : ''}</div><div class="ln"></div>Holder's Signature</div>
    <div class="sg"><div class="si">${c.authSign ? `<img src="${src(c.authSign)}" alt="">` : ''}</div><div class="ln"></div>Issuing Authority<b>${H(c.auth)}</b></div></div>`;
  const F = (l, v, cls = '') => `<div class="f ${cls}"><div class="lbl">${l}</div><div class="val">${v}</div></div>`;
  const fieldsTop = e => `${F('ID Card No.', V(e.cardNo), 'cno')}
    <div class="g2">${F('Date of Joining', fd(e.doj))}${F('Date of Issue', fd(e.issue))}</div>
    ${F("Father's / Spouse's Name", V(e.father), 'one')}${F('Emergency Contact', V(e.emergency), 'one')}
    ${e.email ? F('Email', H(e.email), 'one') : ''}
    ${F('Residential Address', V(e.address), 'addr')}`;
  const backBody = (e, c, pos) => `<div class="bkb" style="${pos}">${fieldsTop(e)}${notes(c)}${sigs(e, c)}</div>`;
  const rows = (e, list) => list.map(([l, v]) => `<div class="r"><span>${l}</span><em>${v}</em></div>`).join('');
  const stdRows = e => [['Employee ID', V(e.empId)], ['Date of Birth', fd(e.dob)], ['Blood Group', V(e.blood)], ['Mobile', V(e.mobile)], ['Valid Upto', fd(e.expiry)]];

  const T = {};

  /* 1 ─ Government Red */
  T['gov-red'] = {
    name: 'Government Red', orient: 'p', desc: 'Bold red header, round photo',
    front: (e, c) => `<div class="idc p t-red">
      <svg class="bg" viewBox="0 0 540 856" preserveAspectRatio="none">
        <polygon fill="#d32f2f" points="0,0 540,0 540,252 0,372"/>
        <polygon fill="#a3141a" points="0,0 236,0 0,178"/>
        <polygon fill="#ef8a8a" opacity=".55" points="392,0 540,0 540,218 432,152"/>
        <polygon fill="#c3191f" points="0,384 540,264 540,274 0,394"/>
        <polygon fill="#c3191f" points="0,790 540,758 540,856 0,856"/>
        <polygon fill="#9f1218" points="0,818 320,800 540,856 0,856"/>
      </svg>
      <div class="a lg" style="left:24px">${logo(c, 'emblem')}</div>
      <div class="a lg" style="right:24px">${logo(c, 'tripura')}</div>
      <div class="a hd"><b data-fit>${GOV}</b><span class="o">${H(c.office)}</span><span class="d">${district(e, c)}</span></div>
      <div class="a pho">${photo(e)}</div>
      <div class="a nm" data-fit>${V(e.name)}</div>
      <div class="a ds" data-fit>${V(e.designation)}</div>
      <div class="a dp" data-fit>${V(e.dept)}</div>
      <div class="a rows">${rows(e, stdRows(e))}</div>
      <div class="a ft" data-fit>ID No. ${V(e.cardNo)}</div></div>`,
    back: (e, c) => `<div class="idc p t-red">
      <svg class="bg" viewBox="0 0 540 856" preserveAspectRatio="none">
        <polygon fill="#ef8a8a" points="0,0 150,0 0,100"/><polygon fill="#c3191f" points="0,0 80,0 0,54"/>
        <polygon fill="#ef8a8a" points="540,0 390,0 540,100"/><polygon fill="#c3191f" points="540,0 460,0 540,54"/>
        <polygon fill="#c3191f" points="0,832 540,808 540,856 0,856"/>
      </svg>
      <div class="a lgb" style="left:38px">${logo(c, 'emblem')}</div>
      <div class="a lgb" style="right:36px">${logo(c, 'tripura')}</div>
      <div class="a hdb"><b data-fit>${GOV}</b><span>${H(c.office)}</span></div>
      <div class="a tric" style="left:40px;right:40px;top:142px;height:5px"></div>
      ${backBody(e, c, 'left:40px;right:40px;top:164px;bottom:58px')}</div>`
  };

  /* 2 ─ Navy & Gold */
  T['navy-gold'] = {
    name: 'Navy & Gold', orient: 'p', desc: 'Executive navy with gold trim',
    front: (e, c) => `<div class="idc p t-navy">
      <div class="a hb"></div>
      <svg class="bg" viewBox="0 0 540 856"><circle cx="470" cy="40" r="150" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="30"/><circle cx="60" cy="250" r="110" fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="22"/></svg>
      <div class="a gl" style="top:268px"></div>
      <div class="a lg" style="left:24px">${logo(c, 'emblem')}</div>
      <div class="a lg" style="right:24px">${logo(c, 'tripura')}</div>
      <div class="a hd"><b data-fit>${GOV}</b><span class="o">${H(c.office)}</span><span class="d">${district(e, c)}</span></div>
      <div class="a pill"><span>EMPLOYEE IDENTITY CARD</span></div>
      <div class="a pho">${photo(e)}</div>
      <div class="a nm" data-fit>${V(e.name)}</div>
      <div class="a ds" data-fit>${V(e.designation)}</div>
      <div class="a dp" data-fit>${V(e.dept)}</div>
      <div class="a grid">
        <div class="c"><div class="lbl">Employee ID</div><div class="v">${V(e.empId)}</div></div>
        <div class="c"><div class="lbl">Blood Group</div><div class="v" style="color:#c62828">${V(e.blood)}</div></div>
        <div class="c"><div class="lbl">Date of Birth</div><div class="v">${fd(e.dob)}</div></div>
        <div class="c"><div class="lbl">Mobile</div><div class="v">${V(e.mobile)}</div></div>
      </div>
      <div class="a fb"><div class="tric" style="height:6px"></div></div>
      <div class="a ft"><b data-fit>ID No. ${V(e.cardNo)}</b><span>Valid upto ${fd(e.expiry)}</span></div></div>`,
    back: (e, c) => `<div class="idc p t-navy">
      <div class="a hbb"></div>
      <div class="a gl" style="top:150px"></div>
      <div class="a lgs" style="left:24px">${logo(c, 'emblem')}</div>
      <div class="a lgs" style="right:24px">${logo(c, 'tripura')}</div>
      <div class="a hd" style="left:118px;right:118px;top:36px"><b data-fit>${GOV}</b><span class="o">${H(c.office)}</span></div>
      ${backBody(e, c, 'left:38px;right:38px;top:176px;bottom:66px')}
      <div class="a fbb"><div class="tric"></div><span>GOVERNMENT OF TRIPURA</span></div></div>`
  };

  /* 3 ─ Tricolour */
  T['tricolour'] = {
    name: 'Tricolour', orient: 'p', desc: 'Saffron, white & green',
    front: (e, c) => `<div class="idc p t-tri">
      <div class="a sf"></div>
      <img class="a wm" src="${src(c.emblem || LOGOS.emblem)}" alt="" style="object-fit:contain">
      <div class="a lg" style="left:28px">${logo(c, 'emblem')}</div>
      <div class="a lg" style="right:26px">${logo(c, 'tripura')}</div>
      <div class="a hd"><i>त्रिपुरा सरकार</i><b data-fit>${GOV}</b><span>${H(c.office)}</span></div>
      <div class="a bands" style="top:164px"></div>
      <div class="a pho">${photo(e)}</div>
      <div class="a nm" data-fit>${V(e.name)}</div>
      <div class="a ds" data-fit>${V(e.designation)}</div>
      <div class="a dp" data-fit>${V(e.dept)}</div>
      <div class="a rows">${rows(e, stdRows(e))}</div>
      <div class="a fb"></div>
      <div class="a ft" data-fit>ID No. ${V(e.cardNo)}</div></div>`,
    back: (e, c) => `<div class="idc p t-tri">
      <div class="a sf"></div>
      <div class="a lgs" style="left:30px">${logo(c, 'emblem')}</div>
      <div class="a lgs" style="right:28px">${logo(c, 'tripura')}</div>
      <div class="a hd" style="top:28px;left:118px;right:118px"><i>त्रिपुरा सरकार</i><b data-fit>${GOV}</b><span>${H(c.office)}</span></div>
      <div class="a bands" style="top:136px"></div>
      ${backBody(e, c, 'left:40px;right:40px;top:172px;bottom:66px')}
      <div class="a fbb">${H(district(e, c) || 'TRIPURA')}</div></div>`
  };

  /* 4 ─ Emerald Minimal */
  T['emerald'] = {
    name: 'Emerald Minimal', orient: 'p', desc: 'Clean layout with side band & QR',
    front: (e, c) => `<div class="idc p t-emr">
      <div class="a side"></div><div class="a sd2 tricv"></div>
      <div class="a vt"><span>${GOV}</span></div>
      <div class="a le">${logo(c, 'emblem')}</div>
      <div class="a lt">${logo(c, 'tripura')}</div>
      <div class="a hd"><b data-fit>${GOV}</b><span>${H(c.office)}</span></div>
      <div class="a hr" style="top:142px"></div>
      <div class="a pho">${photo(e)}</div>
      <div class="a info">
        <div class="lbl">Employee ID</div><div class="v">${V(e.empId)}</div>
        <div class="lbl">Blood Group</div><div class="v bg2">${V(e.blood)}</div>
        <div class="lbl">Valid Upto</div><div class="v">${fd(e.expiry)}</div>
      </div>
      <div class="a nm" data-fit>${V(e.name)}</div>
      <div class="a ds" data-fit>${V(e.designation)}</div>
      <div class="a dp" data-fit>${V(e.dept)}</div>
      <div class="a rows">${rows(e, [['Date of Birth', fd(e.dob)], ['Mobile', V(e.mobile)], ['District', V(e.district || c.district)], ['Gender', V(e.gender)]])}</div>
      <div class="a cn"><div class="lbl">Card No.</div><div class="v">${V(e.cardNo)}</div></div>
      <div class="a qrf">${qr(e)}</div></div>`,
    back: (e, c) => `<div class="idc p t-emr">
      <div class="a side"></div><div class="a sd2 tricv"></div>
      <div class="a vt"><span>EMPLOYEE IDENTITY CARD</span></div>
      <div class="a les">${logo(c, 'emblem')}</div>
      <div class="a lts">${logo(c, 'tripura')}</div>
      <div class="a hd hds"><b data-fit>${GOV}</b><span>${H(c.office)}</span></div>
      <div class="a hr" style="top:128px"></div>
      ${backBody(e, c, 'left:106px;right:24px;top:148px;bottom:30px')}</div>`
  };

  /* 5 ─ Landscape Blue */
  T['land-blue'] = {
    name: 'Landscape Blue', orient: 'l', desc: 'Horizontal card, blue header',
    front: (e, c) => `<div class="idc l t-blue">
      <div class="a hb"></div><div class="a st tric" style="top:128px"></div>
      <div class="a lg" style="left:22px">${logo(c, 'emblem')}</div>
      <div class="a lg" style="right:22px">${logo(c, 'tripura')}</div>
      <div class="a hd"><b data-fit>${GOV}</b><span class="o">${H(c.office)}</span><span class="d">${district(e, c)}</span></div>
      <div class="a pho">${photo(e)}</div>
      <div class="a bgb">BLOOD GROUP&nbsp;&nbsp;${V(e.blood)}</div>
      <div class="a nm" data-fit>${V(e.name)}</div>
      <div class="a ds" data-fit>${V(e.designation)}</div>
      <div class="a dp" data-fit>${V(e.dept)}</div>
      <div class="a grid">
        <div><div class="lbl">Employee ID</div><div class="v">${V(e.empId)}</div></div>
        <div><div class="lbl">Date of Birth</div><div class="v">${fd(e.dob)}</div></div>
        <div><div class="lbl">Mobile</div><div class="v">${V(e.mobile)}</div></div>
        <div><div class="lbl">Valid Upto</div><div class="v">${fd(e.expiry)}</div></div>
        <div><div class="lbl">District</div><div class="v">${V(e.district || c.district)}</div></div>
        <div><div class="lbl">Gender</div><div class="v">${V(e.gender)}</div></div>
      </div>
      <div class="a fb"><b data-fit>ID No. ${V(e.cardNo)}</b><span>Employee Identity Card</span></div></div>`,
    back: (e, c) => `<div class="idc l t-blue">
      <div class="a hbs"></div><div class="a st tric" style="top:92px;height:6px"></div>
      <div class="a lgs" style="left:20px">${logo(c, 'emblem')}</div>
      <div class="a lgs" style="right:20px">${logo(c, 'tripura')}</div>
      <div class="a hds"><b data-fit>${GOV}</b><span>${H(c.office)}</span></div>
      <div class="bkb" style="left:36px;width:484px;top:116px;bottom:56px">${fieldsTop(e)}</div>
      <div class="a col2"><div class="qr">${qr(e)}</div>${notes(c)}${sigs(e, c, false)}</div>
      <div class="a fbs">GOVERNMENT OF TRIPURA</div></div>`
  };

  /* Shrinks [data-fit] text until it fits on one line. Element must be in the DOM. */
  function fitAll(root) {
    root.querySelectorAll('[data-fit]').forEach(el => {
      let fs = parseFloat(getComputedStyle(el).fontSize); const min = Math.max(10, Math.round(fs * 0.55));
      while (el.scrollWidth > el.clientWidth + 1 && fs > min) { fs -= 1; el.style.fontSize = fs + 'px'; }
      if (el.scrollWidth > el.clientWidth + 1) el.style.textOverflow = 'ellipsis';
    });
  }
  const SIZE = { p: [540, 856], l: [856, 540] };
  window.IDT = { T, fitAll, SIZE, fd, H, get: k => T[k] || T['gov-red'] };
})();
