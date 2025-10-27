// General al entral
let currentUser = { role: 'guest', email: null };
let orders = [];
let currentFilter = 'all';
let emailBuffer = '';
let seatSelection = [];
let suggestions = [];

// Eventos de muestra
const allEvents = [
  { id:1, title:'Concierto de la Orquesta Sinfónica UANL', date:'2025-11-15', location:'Auditorio Luis Elizondo', price:150, isFree:false, isOnline:false, hasSeating:true,  category:'Música', faculty:'Artes Visuales', image:'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=1200', exclusive:false },
  { id:2, title:'Conferencia: Inteligencia Artificial',     date:'2025-11-10', location:'FIME - Sala de Conferencias', price:0,   isFree:true,  isOnline:false, hasSeating:false, category:'Tecnología', faculty:'FIME', image:'https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=1200', exclusive:false },
  { id:3, title:'Festival de Danza Contemporánea',          date:'2025-11-20', location:'Teatro Universitario',       price:0,   isFree:true,  isOnline:false, hasSeating:true,  category:'Arte', faculty:'Artes Visuales', image:'https://images.unsplash.com/photo-1508807526345-15e9b5f4eaff?w=1200', exclusive:false },
  { id:4, title:'Torneo de Robótica',                       date:'2025-11-25', location:'Centro Deportivo',           price:50,  isFree:false, isOnline:false, hasSeating:false, category:'Tecnología', faculty:'FIME', image:'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200', exclusive:true },
  { id:5, title:'Obra de Teatro: Bodas de Sangre',          date:'2025-11-18', location:'Auditorio Principal',        price:100, isFree:false, isOnline:false, hasSeating:true,  category:'Teatro', faculty:'Artes Visuales', image:'https://images.unsplash.com/photo-1503095396549-807759245b35?w=1200', exclusive:false },
  { id:6, title:'Simposio de Medicina Moderna (En línea)',  date:'2025-11-22', location:'Evento en línea (Zoom)',     price:0,   isFree:true,  isOnline:true,  hasSeating:false, category:'Académico', faculty:'Medicina', image:'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200', exclusive:true },
  { id:7, title:'Seminario Exclusivo de Investigación',     date:'2025-11-28', location:'Centro de Investigación',    price:0,   isFree:true,  isOnline:false, hasSeating:true,  category:'Académico', faculty:'FCFM', image:'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200', exclusive:true }
];


const $ = s => document.querySelector(s);
const saveState = () => {
  try { localStorage.setItem('uanl_user', JSON.stringify(currentUser)); } catch(e){}
  try { localStorage.setItem('uanl_orders', JSON.stringify(orders)); } catch(e){}
  try { localStorage.setItem('uanl_suggestions', JSON.stringify(suggestions)); } catch(e){}
};
const loadState = () => {
  try { const u = localStorage.getItem('uanl_user'); if(u) currentUser = JSON.parse(u); } catch(e){}
  try { const o = localStorage.getItem('uanl_orders'); if(o) orders = JSON.parse(o); } catch(e){}
  try { const s = localStorage.getItem('uanl_suggestions'); if(s) suggestions = JSON.parse(s); } catch(e){}
};
const formatDate = d => new Date(d).toLocaleDateString('es-MX', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
const emailValid = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

function navigateToList(){ location.hash = '#list'; }
function navigateToDetail(id){ location.hash = '#event-' + id; }
function navigateToMyEvents(){ if(currentUser.role==='guest'){ openLoginPage(); return; } location.hash = '#myevents'; }
function navigateToSuggest(){ if(currentUser.role!=='teacher'){ alert('Solo los maestros pueden sugerir eventos'); return; } location.hash = '#suggest'; }

// Encabezado según el rol
function setHeaderByRole(){
  $('#roleHint').textContent = (currentUser.role==='guest' ? 'Modo Invitado' : (currentUser.role==='student' ? 'Estudiante' : 'Maestro'));
  $('#btnLogin').style.display    = currentUser.role==='guest' ? 'inline-flex' : 'none';
  $('#btnMyEvents').style.display = currentUser.role==='guest' ? 'none' : 'inline-flex';
  $('#btnSuggest').style.display  = currentUser.role==='teacher' ? 'inline-flex' : 'none';
  $('#btnLogout').style.display   = currentUser.role==='guest' ? 'none' : 'inline-flex';
}

function logout(){
  currentUser = { role:'guest', email:null };
  saveState();
  setHeaderByRole();
  navigateToList();
}

// Login
let loginPageRole = 'student';

function openLoginPage(){
  hideAllViews();
  $('#loginView').style.display='flex';
  loginPageRole = 'student';
  updateLoginTab();
}
function closeLoginPage(){
  $('#loginView').style.display='none';
  navigateToList();
}
function switchLoginTab(role){
  loginPageRole = role;
  updateLoginTab();
}
function updateLoginTab(){
  $('#tabStudent').classList.toggle('active', loginPageRole==='student');
  $('#tabTeacher').classList.toggle('active', loginPageRole==='teacher');
  const label = loginPageRole==='student' ? 'Alumno' : 'Maestro';
  $('#btnLoginSubmit').textContent = 'Iniciar Sesión como ' + label;
}
function doLoginPage(){
  const email = ($('#loginEmailPage').value||'').trim();
  const password = ($('#loginPassword').value||'').trim();

  if(!emailValid(email)){ alert('Ingresa un correo institucional válido.'); return; }
  if(!password){ alert('Ingresa tu contraseña.'); return; }

  currentUser = { role: loginPageRole, email };
  saveState();
  setHeaderByRole();
  closeLoginPage();
  navigateToList();
  setTimeout(()=>{ showList(); filterEvents(); }, 50);
}

// Lista de eventos
function renderEvents(list){
  const grid = $('#eventsGrid');
  const no = $('#noResults');

  if(!list.length){ grid.innerHTML=''; no.style.display='block'; return; }
  no.style.display='none';

  grid.innerHTML = list.map(ev=>{
    const isLocked = ev.exclusive && currentUser.role==='guest';
    const badgeClass = ev.isFree ? 'badge-free' : 'badge-paid';
    const badgeText  = ev.isFree ? 'GRATIS' : '$' + ev.price + ' MXN';
    
    // Tipo de entrada
    // Todos los eventos gratuitos son entrada general
    // Solo eventos de paga pueden tener asientos numerados
    let seatingText;
    if (ev.isOnline) {
      seatingText = 'En línea';
    } else if (ev.isFree) {
      seatingText = 'Entrada General';
    } else {
      seatingText = ev.hasSeating ? 'Asientos Numerados' : 'Entrada General';
    }
    
    const exclusiveBadge = ev.exclusive ? '<span class="tag tag-exclusive">EXCLUSIVO UANL</span>' : '';
    const lockOverlay = isLocked ? `
      <div class="lock-overlay">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
        <div>Solo para comunidad UANL</div>
      </div>` : '';

    const onClick = isLocked ? 'openLoginPage()' : `navigateToDetail(${ev.id})`;

    return `
      <div class="event-card ${isLocked?'locked':''}" onclick="${onClick}">
        <div class="event-image">
          <img src="${ev.image}" alt="${ev.title}">
          <div class="event-badge ${badgeClass}">${badgeText}</div>
          ${lockOverlay}
        </div>
        <div class="event-header">
          <div class="event-title">${ev.title}</div>
          <div class="event-tags">
            <span class="tag tag-outline">${ev.faculty}</span>
            <span class="tag tag-secondary">${ev.category}</span>
            ${exclusiveBadge}
          </div>
        </div>
        <div class="event-content">
          <div class="event-info">${formatDate(ev.date)}</div>
          <div class="event-info">${ev.location}</div>
          <div class="event-info">${seatingText}</div>
        </div>
      </div>
    `;
  }).join('');
}

function filterEvents(){
  const q = ($('#searchInput')?.value || '').toLowerCase();
  const fac = $('#facultyFilter')?.value || 'Todas';
  const cat = $('#categoryFilter')?.value || 'Todas';

  const list = allEvents.filter(ev=>{
    const s = ev.title.toLowerCase().includes(q) || ev.category.toLowerCase().includes(q) || ev.faculty.toLowerCase().includes(q);
    const t = currentFilter==='all' || (currentFilter==='free' && ev.isFree) || (currentFilter==='paid' && !ev.isFree);
    const f = fac==='Todas' || ev.faculty===fac;
    const c = cat==='Todas' || ev.category===cat;
    return s && t && f && c;
  });

  renderEvents(list);
}

function filterByType(t){
  currentFilter = t;
  $('#btnAll')?.classList.remove('active');
  $('#btnFree')?.classList.remove('active');
  $('#btnPaid')?.classList.remove('active','orange');
  if(t==='all')  $('#btnAll')?.classList.add('active');
  if(t==='free') $('#btnFree')?.classList.add('active');
  if(t==='paid') $('#btnPaid')?.classList.add('active','orange');
  filterEvents();
}

// Detalle del evento
function renderEventDetail(id){
  const ev = allEvents.find(e => e.id === Number(id));
  if(!ev){ navigateToList(); return; }

  if(ev.exclusive && currentUser.role==='guest'){
    alert('Este evento es exclusivo para la comunidad UANL. Por favor inicia sesión.');
    openLoginPage();
    return;
  }

  hideAllViews();
  const view = $('#detailView');
  view.style.display = 'block';

  const priceBadge = ev.isFree
    ? '<span class="tag tag-secondary">GRATIS</span>'
    : `<span class="tag" style="background:var(--uanl-gold);color:var(--uanl-blue);font-weight:800">$${ev.price} MXN</span>`;
  
  // Determinar el tipo de entrada según sea gratis o de paga
  // Todos los eventos gratuitos son entrada general
  // Solo eventos de paga pueden tener asientos numerados
  let modeBadge;
  if (ev.isOnline) {
    modeBadge = '<span class="tag tag-outline">EN LÍNEA</span>';
  } else if (ev.isFree) {
    modeBadge = '<span class="tag tag-outline">ENTRADA GENERAL</span>';
  } else {
    modeBadge = ev.hasSeating 
      ? '<span class="tag tag-outline">ASIENTOS NUMERADOS</span>' 
      : '<span class="tag tag-outline">ENTRADA GENERAL</span>';
  }
  
  const exclusiveBadge = ev.exclusive ? '<span class="tag tag-exclusive">EXCLUSIVO UANL</span>' : '';
  // Solo eventos de paga con asientos numerados pueden seleccionar asientos
  const canSelectSeats = !ev.isFree && ev.hasSeating;
  const cta = ev.isFree ? 'Registrar' : (canSelectSeats ? 'Continuar a Selección de Asientos' : 'Continuar a Pago');

  view.innerHTML = `
    <div class="backbar"><a class="link" href="#list" onclick="navigateToList()">← Volver a Eventos</a></div>
    <article class="detail-card">
      <div class="detail-hero">
        <img src="${ev.image}" alt="${ev.title}">
        <div class="band">
          <div class="detail-title">${ev.title}</div>
          <div class="event-tags" style="margin-top:.4rem">${priceBadge} ${modeBadge} ${exclusiveBadge}</div>
        </div>
      </div>
      <div class="detail-grid">
        <section>
          <h3 style="margin:.25rem 0 .5rem">Descripción del Evento</h3>
          <p class="note">Disfruta y participa en este evento organizado por la UANL. Revisa los detalles y confirma tu registro.</p>
          <h4 style="margin:1rem 0 .5rem">Detalles</h4>
          <div class="kv"><b>${formatDate(ev.date)}</b></div>
          <div class="kv">19:00 hrs</div>
          <div class="kv">${ev.location}</div>
          <div class="kv">${ev.isOnline ? 'Evento en línea' : (ev.isFree ? 'Entrada General' : (ev.hasSeating ? 'Asientos Numerados' : 'Entrada General'))}</div>
          <div class="kv">${ev.faculty}</div>
        </section>
        <aside class="aside">
          <h4>Registro al Evento</h4>
          <div class="note">${ev.isFree ? 'El registro es gratuito. Se generará un QR de acceso.' : 'Ingresa tu correo para continuar con la compra.'}</div>
          <div style="margin:.6rem 0">
            <label>Correo electrónico</label>
            <input id="detail_email" type="email" placeholder="tucorreo@uanl.mx">
          </div>
          <button id="detail_cta" class="btn btn-primary" style="width:100%" disabled>${cta}</button>
          <div class="note" style="margin-top:.6rem">Recibirás un código QR por correo. El QR es tu boleto de entrada.</div>
        </aside>
      </div>
    </article>
  `;

  const emailInput = $('#detail_email');
  const ctaBtn = $('#detail_cta');
  const seedEmail = currentUser.email || emailBuffer || (currentUser.role!=='guest' ? (currentUser.role+'@uanl.mx') : '');
  if(seedEmail){ emailInput.value = seedEmail; }

  function sync(){ ctaBtn.disabled = !emailValid(emailInput.value); }
  emailInput.addEventListener('input', sync);
  sync();

  ctaBtn.addEventListener('click', ()=>{
    emailBuffer = emailInput.value.trim();
    if(!emailValid(emailBuffer)) return;
    currentUser.email = emailBuffer; saveState();
    if(ev.isFree){ completeOrder(ev, []); }
    else { 
      const canSelectSeats = !ev.isFree && ev.hasSeating;
      if(canSelectSeats) renderSeats(ev); 
      else openPay(ev, []); 
    }
  });
}

// Selección de asientos
function renderSeats(ev){
  hideAllViews();
  $('#seatsView').style.display='block';

  const rows = 'ABCDEFGH'.split('');
  const cols = 16;
  const busySet = new Set();
  for(let i=0;i<45;i++){
    busySet.add(rows[Math.floor(Math.random()*rows.length)] + (1+Math.floor(Math.random()*cols)));
  }

  seatSelection = [];
  const root = $('#seatsView');
  root.innerHTML = `
    <div class="backbar"><a class="link" href="#event-${ev.id}" onclick="renderEventDetail(${ev.id})">← Volver</a></div>
    <h3 style="margin:.2rem 0 .8rem">Selección de Asientos</h3>
    <div class="note" style="margin-bottom:.4rem">${ev.title}</div>
    <div class="detail-grid">
      <section class="detail-card" style="padding:1rem">
        <div class="stage">ESCENARIO</div>
        <div class="legend">
          <span><span class="dot free"></span> Disponible</span>
          <span><span class="dot sel"></span> Seleccionado</span>
          <span><span class="dot busy"></span> Ocupado</span>
        </div>
        <div id="grid" class="seat-grid"></div>
      </section>
      <aside class="side-card">
        <h4>Resumen de Compra</h4>
        <div class="kv">Asientos seleccionados: <b id="selCount">0</b></div>
        <div class="kv">Precio por asiento: <b>$${ev.price} MXN</b></div>
        <div class="kv">Total: <b id="total">$0 MXN</b></div>
        <div class="note" id="selList" style="margin:.4rem 0">Selecciona al menos un asiento para continuar</div>
        <button id="goPay" class="btn btn-primary" style="width:100%" disabled>Confirmar y Pagar</button>
      </aside>
    </div>
  `;

  const grid = $('#grid'), selCount=$('#selCount'), total=$('#total'), note=$('#selList'), goPay=$('#goPay');

  let html='';
  rows.forEach(r=>{
    for(let c=1;c<=cols;c++){
      const id = r + c;
      const busy = busySet.has(id);
      html += `<button class="seat ${busy?'busy':''}" data-id="${id}" ${busy?'disabled':''}>${c}</button>`;
    }
  });
  grid.innerHTML = html;

  grid.addEventListener('click', e=>{
    const b = e.target.closest('.seat');
    if(!b || b.classList.contains('busy')) return;
    const id = b.dataset.id;
    if(b.classList.contains('sel')){
      b.classList.remove('sel');
      seatSelection = seatSelection.filter(x=>x!==id);
    }else{
      seatSelection.push(id);
      b.classList.add('sel');
    }
    updateSide();
  });

  function updateSide(){
    selCount.textContent = seatSelection.length;
    total.textContent = '$' + (seatSelection.length * ev.price) + ' MXN';
    note.innerHTML = seatSelection.length
      ? 'Asientos: ' + seatSelection.map(s=>`<span class="tag tag-outline">${s}</span>`).join(' ')
      : 'Selecciona al menos un asiento para continuar';
    goPay.disabled = seatSelection.length===0;
  }

  goPay.addEventListener('click', ()=> openPay(ev, seatSelection.slice()));
}

// Pago
let pendingPayment = null;

function openPay(ev, seats){
  pendingPayment = { ev, seats, email: currentUser.email || emailBuffer };
  const total = (seats.length||1)*ev.price;

  $('#paySummary').innerHTML = `
    <div><span>Evento:</span> <b>${ev.title}</b></div>
    <div><span>Total a Pagar:</span> <b>$${total} MXN</b></div>
  `;
  $('#pm_paybtn').textContent = `Pagar $${total} MXN`;
  $('#payModal').style.display='flex';
  $('#pm_paybtn').onclick = confirmPay;
}

function closePayModal(){ $('#payModal').style.display='none'; }

function confirmPay(){
  const name = $('#pm_name').value.trim();
  const card = $('#pm_card').value.trim();
  const exp  = $('#pm_exp').value.trim();
  const cvv  = $('#pm_cvv').value.trim();
  if(!name || card.replace(/\s/g,'').length<12 || exp.length<4 || cvv.length<3){
    alert('Completa los datos de pago.');
    return;
  }
  closePayModal();
  completeOrder(pendingPayment.ev, pendingPayment.seats);
  pendingPayment = null;
}

// Completar orden
function completeOrder(ev, seats){
  const code = 'QR-' + Math.random().toString(36).slice(2,10).toUpperCase();
  orders.push({
    id: 'o'+Date.now(),
    eventId: ev.id,
    email: currentUser.email || emailBuffer || (currentUser.role+'@uanl.mx'),
    qty: Math.max(1, seats.length||0),
    seats: seats,
    price: ev.price,
    created: new Date().toISOString(),
    code
  });
  saveState();
  renderSuccess(ev, code, seats);
}

function renderSuccess(ev, code, seats){
  hideAllViews();
  $('#successView').style.display='block';
  const v = $('#successView');

  const zoomLink = 'https://zoom.us/j/example' + Math.floor(Math.random()*1000000);

  const emailSection = `
    <div class="success-email-box">
      <div class="email-icon"></div>
      <div>Se ha enviado un correo de confirmación a:</div>
      <div class="email-text">${currentUser.email || emailBuffer}</div>
    </div>
  `;

  const onlineSection = ev.isOnline ? `
    <div class="online-access-box">
      <div class="online-header">
        <span class="online-icon"></span>
        <span style="font-weight:600">Acceso al Evento en Línea</span>
      </div>
      <div class="online-content">
        <div class="online-label">Enlace de acceso al evento:</div>
        <div class="zoom-link-box">${zoomLink}</div>
        <div class="online-buttons">
          <button class="btn-copy" onclick="navigator.clipboard.writeText('${zoomLink}').then(()=>alert('Enlace copiado'))">Copiar Enlace</button>
          <button class="btn-open" onclick="window.open('${zoomLink}','_blank')">Abrir Enlace</button>
        </div>
        <div class="online-note">Guarda este enlace para acceder el día de la transmisión</div>
      </div>
    </div>
  ` : `
    <div style="margin:.6rem 0;text-align:center">
      <div class="qr-box"><img alt="QR" src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(code)}"></div>
      <div class="note" style="margin-top:.4rem">Este QR es tu boleto de entrada</div>
    </div>
  `;

  v.innerHTML = `
    <article class="detail-card" style="padding:1.5rem 1.5rem">
      <div class="success-header">
        <div class="success-icon">✓</div>
        <div>
          <div class="success-title">¡Registro Exitoso!</div>
          <div class="success-subtitle">Tu registro ha sido procesado correctamente</div>
        </div>
      </div>
      ${emailSection}
      ${onlineSection}
      <h4 style="margin:1.5rem 0 .75rem;font-size:1.1rem">Detalles del Evento</h4>
      <div class="detail-card" style="padding:1rem;margin:.5rem 0">
        <div class="kv">Evento: <b>${ev.title}</b></div>
        <div class="kv">Fecha y Hora: <b>${formatDate(ev.date)} · 19:00 hrs</b></div>
        <div class="kv">Ubicación: ${ev.location}</div>
        ${seats?.length ? `<div class="kv">Asientos: ${seats.map(s=>`<span class="tag tag-outline">${s}</span>`).join(' ')}</div>` : ''}
        <div class="kv">Total Pagado: <b>$${(seats.length||1)*ev.price} MXN</b></div>
      </div>
      ${!ev.isOnline ? '<div class="note" style="margin:.6rem 0">1) Guarda este QR • 2) Preséntalo al llegar • 3) Llega 15 min antes • 4) Revisa tu correo.</div>' : ''}
      <div style="display:flex;gap:.6rem;justify-content:flex-end;margin-top:1rem">
        <button class="btn btn-primary" onclick="navigateToList()">Volver a Eventos</button>
      </div>
    </article>
  `;
}

// Mis eventos ALUMNOS/MAESTROS
function renderMyEvents(){
  if(currentUser.role==='guest'){ openLoginPage(); return; }
  hideAllViews();
  $('#myEventsView').style.display='block';

  const email = currentUser.email;
  const mine = orders.filter(o=>o.email===email).map(o=>({ ...o, ev: allEvents.find(e=>e.id===o.eventId) }));
  const now = new Date();
  const upcoming = mine.filter(x=> new Date(x.ev.date)>=now).sort((a,b)=>new Date(a.ev.date)-new Date(b.ev.date));
  const past = mine.filter(x=> new Date(x.ev.date)< now).sort((a,b)=>new Date(b.ev.date)-new Date(a.ev.date));
  const v = $('#myEventsView');

  v.innerHTML = `
    <div class="backbar"><a class="link" href="#list" onclick="navigateToList()">← Volver</a></div>
    <h2>Mis eventos</h2>
    <div class="note">${currentUser.role.toUpperCase()} · ${email}</div>
    <h3 style="margin:1rem 0 .4rem">Próximos Eventos</h3>
    ${upcoming.length? upcoming.map(cardOrder).join('') : '<div class="note">No tienes eventos próximos registrados.</div>'}
    <h3 style="margin:1rem 0 .4rem">Eventos Pasados</h3>
    ${past.length? past.map(cardOrder).join('') : '<div class="note">Aún no tienes eventos pasados.</div>'}
  `;
}
function cardOrder(o){
  return `
    <article class="detail-card" style="padding:1rem;margin:.6rem 0">
      <div style="display:flex;gap:1rem;align-items:center">
        <img src="${o.ev.image}" style="width:120px;height:80px;object-fit:cover;border-radius:8px" alt="${o.ev.title}">
        <div style="flex:1">
          <div style="font-weight:700">${o.ev.title}</div>
          <div class="note">${formatDate(o.ev.date)} · ${o.ev.location}</div>
          <div class="note">Código: <span class="qr-box">${o.code}</span></div>
          ${o.seats?.length? `<div class="note">Asientos: ${o.seats.join(', ')}</div>`:''}
        </div>
        <button class="btn btn-primary" onclick="navigateToDetail(${o.ev.id})">Ver detalle</button>
      </div>
    </article>
  `;
}

// Sugerir nuevo evento MAESTROS
function renderSuggestView(){
  if(currentUser.role!=='teacher'){ alert('Solo los maestros pueden sugerir eventos'); navigateToList(); return; }

  hideAllViews();
  $('#suggestView').style.display='block';
  const v = $('#suggestView');

  v.innerHTML = `
    <div class="backbar"><a class="link" href="#list" onclick="navigateToList()">← Volver</a></div>
    <h2>Sugerir Nuevo Evento</h2>
    <div class="note">Como maestro, puedes sugerir eventos al administrador para su aprobación</div>

    <article class="detail-card" style="margin-top:1rem;padding:1.5rem">
      <div class="suggest-form">
        <div class="field">
          <label>Título del Evento *</label>
          <input id="suggest_title" type="text" placeholder="Ej: Conferencia de Biotecnología">
        </div>
        <div class="field">
          <label>Descripción *</label>
          <textarea id="suggest_desc" rows="4" placeholder="Describe el evento, objetivos y público objetivo..."></textarea>
        </div>
        <div class="grid2">
          <div class="field">
            <label>Fecha del Evento *</label>
            <input id="suggest_date" type="date">
          </div>
          <div class="field">
            <label>Hora *</label>
            <input id="suggest_time" type="time" value="19:00">
          </div>
        </div>
        <div class="field">
          <label>Ubicación *</label>
          <input id="suggest_location" type="text" placeholder="Ej: Auditorio Luis Elizondo">
        </div>
        <div class="grid2">
          <div class="field">
            <label>Facultad *</label>
            <select id="suggest_faculty">
              <option value="">Selecciona una facultad</option>
              <option value="FIME">FIME</option>
              <option value="FCFM">FCFM</option>
              <option value="Artes Visuales">Artes Visuales</option>
              <option value="Medicina">Medicina</option>
              <option value="Derecho">Derecho</option>
              <option value="Ciencias Biológicas">Ciencias Biológicas</option>
            </select>
          </div>
          <div class="field">
            <label>Categoría *</label>
            <select id="suggest_category">
              <option value="">Selecciona una categoría</option>
              <option value="Tecnología">Tecnología</option>
              <option value="Arte">Arte</option>
              <option value="Música">Música</option>
              <option value="Teatro">Teatro</option>
              <option value="Académico">Académico</option>
              <option value="Deportes">Deportes</option>
            </select>
          </div>
        </div>
        <div class="grid2">
          <div class="field">
            <label>Tipo de Evento *</label>
            <select id="suggest_type">
              <option value="presencial">Presencial</option>
              <option value="online">En línea</option>
            </select>
          </div>
          <div class="field">
            <label>Costo *</label>
            <select id="suggest_cost">
              <option value="free">Gratuito</option>
              <option value="paid">De pago</option>
            </select>
          </div>
        </div>
        <div class="field" id="priceField" style="display:none">
          <label>Precio (MXN)</label>
          <input id="suggest_price" type="number" min="0" placeholder="0">
        </div>
        <div class="field">
          <label><input type="checkbox" id="suggest_exclusive"> Este evento es exclusivo para la comunidad UANL</label>
        </div>
        <div class="field">
          <label>Comentarios adicionales</label>
          <textarea id="suggest_comments" rows="3" placeholder="Información adicional para el administrador..."></textarea>
        </div>
        <div style="display:flex;gap:.6rem;justify-content:flex-end;margin-top:1.5rem">
          <button class="btn btn-cancel" onclick="navigateToList()">Cancelar</button>
          <button class="btn btn-primary" id="btnSuggestSend">Enviar Sugerencia</button>
        </div>
      </div>
    </article>

    <h3 style="margin:2rem 0 .6rem">Mis Sugerencias</h3>
    <div id="suggestionsList"></div>
  `;

  $('#suggest_cost').addEventListener('change', function(){
    $('#priceField').style.display = this.value === 'paid' ? 'block' : 'none';
  });
  $('#btnSuggestSend').addEventListener('click', submitSuggestion);
  renderSuggestionsList();
}

function submitSuggestion(){
  const title = $('#suggest_title').value.trim();
  const desc  = $('#suggest_desc').value.trim();
  const date  = $('#suggest_date').value;
  const time  = $('#suggest_time').value;
  const location = $('#suggest_location').value.trim();
  const faculty  = $('#suggest_faculty').value;
  const category = $('#suggest_category').value;
  const type  = $('#suggest_type').value;
  const cost  = $('#suggest_cost').value;
  const price = cost==='paid' ? (parseInt($('#suggest_price').value)||0) : 0;
  const exclusive = $('#suggest_exclusive').checked;
  const comments  = $('#suggest_comments').value.trim();

  if(!title || !desc || !date || !location || !faculty || !category){
    alert('Por favor completa todos los campos obligatorios (*)');
    return;
  }
  if(cost==='paid' && price<=0){
    alert('Por favor ingresa un precio válido');
    return;
  }

  const suggestion = {
    id: 's'+Date.now(),
    title,
    description: desc,
    date,
    time,
    location,
    faculty,
    category,
    isOnline: type==='online',
    isFree: cost==='free',
    price,
    exclusive,
    comments,
    suggestedBy: currentUser.email,
    suggestedAt: new Date().toISOString(),
    status: 'pending'
  };

  suggestions.push(suggestion);
  saveState();
  alert('¡Sugerencia enviada exitosamente! El administrador la revisará pronto.');

  // limpiar
  $('#suggest_title').value = '';
  $('#suggest_desc').value = '';
  $('#suggest_date').value = '';
  $('#suggest_time').value = '19:00';
  $('#suggest_location').value = '';
  $('#suggest_faculty').value = '';
  $('#suggest_category').value = '';
  $('#suggest_type').value = 'presencial';
  $('#suggest_cost').value = 'free';
  $('#suggest_price').value = '';
  $('#suggest_exclusive').checked = false;
  $('#suggest_comments').value = '';
  $('#priceField').style.display = 'none';

  renderSuggestionsList();
}

function renderSuggestionsList(){
  const mine = suggestions.filter(s => s.suggestedBy === (currentUser.email||''));
  const container = $('#suggestionsList');
  if(!container) return;

  if(!mine.length){
    container.innerHTML = '<div class="note">No has enviado sugerencias aún.</div>';
    return;
  }

  container.innerHTML = mine.map(s=>{
    const statusClass = s.status==='pending' ? 'tag-secondary' : (s.status==='approved' ? 'tag' : 'tag-outline');
    const statusText  = s.status==='pending' ? 'Pendiente' : (s.status==='approved' ? 'Aprobado' : 'Rechazado');

    return `
      <article class="detail-card" style="padding:1rem;margin:.6rem 0">
        <div style="display:flex;justify-content:space-between;align-items:start;gap:1rem">
          <div style="flex:1">
            <div style="font-weight:700;margin-bottom:.25rem">${s.title}</div>
            <div class="note">${s.description}</div>
            <div class="note" style="margin-top:.4rem">
              ${formatDate(s.date)} · ${s.time} · ${s.location}
            </div>
            <div class="event-tags" style="margin-top:.4rem">
              <span class="tag tag-outline">${s.faculty}</span>
              <span class="tag tag-secondary">${s.category}</span>
              ${s.exclusive ? '<span class="tag tag-exclusive">EXCLUSIVO</span>' : ''}
            </div>
          </div>
          <span class="tag ${statusClass}">${statusText}</span>
        </div>
      </article>
    `;
  }).join('');
}


function hideAllViews(){
  $('#listView').style.display='none';
  $('#detailView').style.display='none';
  $('#seatsView').style.display='none';
  $('#successView').style.display='none';
  $('#myEventsView').style.display='none';
  $('#suggestView').style.display='none';
  $('#loginView').style.display='none';
  $('#heroSection').style.display='none';
}
function showList(){
  $('#listView').style.display='block';
  $('#heroSection').style.display='block';
}

function handleRoute(){
  setHeaderByRole();
  const h = location.hash || '#list';


  if(h !== '#login'){ $('#loginView').style.display='none'; }

  if(h === '#login'){
    openLoginPage();
  } else if(h.startsWith('#event-')){
    renderEventDetail(h.replace('#event-',''));
  } else if(h === '#myevents'){
    renderMyEvents();
  } else if(h === '#suggest'){
    renderSuggestView();
  } else {
    hideAllViews();
    showList();
    filterEvents();
  }
}

window.addEventListener('hashchange', handleRoute);


(function init(){
  loadState();
  setHeaderByRole();
  renderEvents(allEvents);
  handleRoute();
})();