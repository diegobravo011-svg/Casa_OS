// =================== STATE ===================
const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
let selectedMonth = 4; // Default to May (index 4) as per user request
let selectedYear = 2025;

const INGRESO = 6000000;
const PRESUPUESTO = {
  'Dividendo': 2000000,
  'Crédito': 750000,
  'Supermercado': 400000,
  'Comida mascotas': 80000,
  'Delivery / Restorán': 100000,
  'Bencina': 300000,
  'TAG': 60000,
  'Mantención autos': 80000,
  'Seguros autos': 120000,
  'Agua': 40000,
  'Gas': 35000,
  'Electricidad': 80000,
  'Internet / TV': 50000,
  'Gastos comunes': 150000,
  'Universidad': 400000,
  'Farmacia': 120000,
  'Aseo / Limpieza': 100000,
  'Ropa / Calzado': 80000,
  'Salidas / Entretención': 100000,
  'Misceláneos': 80000,
};

let gastos = JSON.parse(localStorage.getItem('casaos_gastos') || '[]');
let bencinas = JSON.parse(localStorage.getItem('casaos_bencinas') || '[]');
let farmaciaGastos = JSON.parse(localStorage.getItem('casaos_farmacia') || '[]');
let superChecks = JSON.parse(localStorage.getItem('casaos_super') || '{}');
let limpiezaChecks = JSON.parse(localStorage.getItem('casaos_limpieza') || '{}');
let meds = JSON.parse(localStorage.getItem('casaos_meds') || JSON.stringify([
  {nombre:'Paracetamol', stock:'ok'},
  {nombre:'Ibuprofeno', stock:'ok'},
  {nombre:'Anticonceptivos', stock:'low'},
  {nombre:'Vitamina D', stock:'out'},
]));

// =================== PANELS ===================
window.showPanel = function(id) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('panel-' + id).classList.add('active');
  const tab = document.querySelector('[data-tab="' + id + '"]');
  if (tab) tab.classList.add('active');
  
  // refresh on show
  if(id === 'dashboard') renderDashboard();
  if(id === 'gastos') renderGastos();
  if(id === 'supermercado') showSuperLista('quincenal', document.querySelector('.inner-tab.active'));
  if(id === 'limpieza') showLimpieza('semanal', null);
  if(id === 'autos') renderAutos();
  if(id === 'farmacia') renderFarmacia();
  if(id === 'menu') showMenuSemana(1, null);
}

// =================== UTILS ===================
function fmt(n) {
  return '$' + Math.round(n).toLocaleString('es-CL');
}
function totalGastos() {
  return gastos.reduce((s,g) => s + g.monto, 0);
}
function totalPorCat() {
  const t = {};
  gastos.forEach(g => { t[g.cat] = (t[g.cat]||0) + g.monto; });
  return t;
}
function save() {
  localStorage.setItem('casaos_gastos', JSON.stringify(gastos));
  localStorage.setItem('casaos_bencinas', JSON.stringify(bencinas));
  localStorage.setItem('casaos_farmacia', JSON.stringify(farmaciaGastos));
  localStorage.setItem('casaos_super', JSON.stringify(superChecks));
  localStorage.setItem('casaos_limpieza', JSON.stringify(limpiezaChecks));
  localStorage.setItem('casaos_meds', JSON.stringify(meds));
}
function today() {
  const d = new Date();
  return d.toISOString().slice(0,10);
}

// =================== GASTOS ===================
window.agregarGasto = function() {
  const desc = document.getElementById('g-desc').value.trim();
  const monto = parseInt(document.getElementById('g-monto').value);
  const cat = document.getElementById('g-cat').value;
  const fecha = document.getElementById('g-fecha').value || today();
  const notas = document.getElementById('g-notas').value.trim();
  if(!desc || !monto) { alert('Ingresa descripción y monto'); return; }
  gastos.push({ id: Date.now(), desc, monto, cat, fecha, notas });
  save();
  document.getElementById('g-desc').value = '';
  document.getElementById('g-monto').value = '';
  document.getElementById('g-notas').value = '';
  renderGastos();
  updateHeader();
}
window.eliminarGasto = function(id) {
  gastos = gastos.filter(g => g.id !== id);
  save();
  renderGastos();
  updateHeader();
}
function renderGastos() {
  const lista = document.getElementById('lista-gastos');
  const sorted = [...gastos].sort((a,b) => b.fecha.localeCompare(a.fecha));
  if(!gastos.length) {
    lista.innerHTML = '<div class="empty-state"><div class="empty-icon">📝</div><div>Aún no hay gastos registrados.</div></div>';
  } else {
    lista.innerHTML = sorted.map(g => `
      <div class="gasto-item">
        <div>
          <div>${g.desc}</div>
          <div class="gasto-cat">${g.cat} · ${g.fecha}${g.notas ? ' · ' + g.notas : ''}</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px">
          <div class="gasto-monto">${fmt(g.monto)}</div>
          <button class="gasto-del" onclick="eliminarGasto(${g.id})">×</button>
        </div>
      </div>
    `).join('');
  }
  const total = totalGastos();
  document.getElementById('total-gastos-label').textContent = fmt(total);
  renderResumenCats();
  updateHeader();
}
function renderResumenCats() {
  const el = document.getElementById('resumen-cats');
  const cats = totalPorCat();
  const allCats = [...new Set([...Object.keys(PRESUPUESTO), ...Object.keys(cats)])];
  el.innerHTML = allCats.map(cat => {
    const gastado = cats[cat]||0;
    const presup = PRESUPUESTO[cat]||0;
    if(!gastado && !presup) return '';
    const pct = presup ? Math.min(100, (gastado/presup)*100) : 100;
    const cls = pct > 100 ? 'fill-over' : pct > 75 ? 'fill-warn' : 'fill-ok';
    return `
      <div class="progress-wrap">
        <div class="progress-header">
          <span>${cat}</span>
          <span>${fmt(gastado)} ${presup ? '/ ' + fmt(presup) : ''}</span>
        </div>
        <div class="progress-bar"><div class="progress-fill ${cls}" style="width:${Math.min(pct,100)}%"></div></div>
      </div>`;
  }).join('');
}

// =================== DASHBOARD ===================
function updateHeader() {
  const total = totalGastos();
  const diff = INGRESO - total;
  const hdrGasto = document.getElementById('hdr-gasto');
  const statTotal = document.getElementById('stat-total');
  const statDisp = document.getElementById('stat-disponible');
  
  if (hdrGasto) hdrGasto.textContent = fmt(total);
  if (statTotal) statTotal.textContent = fmt(total);
  if (statDisp) statDisp.textContent = fmt(diff);
  
  const pill = document.getElementById('pill-diff');
  if(pill) {
    if(diff < 0) {
      pill.className = 'budget-pill danger';
      pill.textContent = 'Déficit: ' + fmt(Math.abs(diff));
    } else {
      pill.className = 'budget-pill ok';
      pill.textContent = 'Disponible: ' + fmt(diff);
    }
  }
}
function renderDashboard() {
  const titleEl = document.querySelector('.section-title');
  if (titleEl) titleEl.textContent = `${MONTH_NAMES[selectedMonth]} ${selectedYear} — Resumen General`;
  
  updateHeader();
  renderDashCats();
  renderUltimosGastos();
  renderSemaforo();
  renderConsejos();
}
function renderDashCats() {
  const el = document.getElementById('dashboard-cats');
  const cats = totalPorCat();
  const allCats = Object.keys(PRESUPUESTO).filter(c => cats[c]||PRESUPUESTO[c]);
  el.innerHTML = allCats.map(cat => {
    const g = cats[cat]||0;
    const p = PRESUPUESTO[cat]||0;
    const pct = p ? Math.min(100,(g/p)*100) : (g?100:0);
    const cls = pct>100?'fill-over':pct>75?'fill-warn':'fill-ok';
    return `
      <div class="chart-bar-wrap">
        <div class="chart-bar-label"><span>${cat}</span><span style="color:var(--muted)">${fmt(g)}${p?' / '+fmt(p):''}</span></div>
        <div class="chart-bar-bg"><div class="chart-bar-fill ${cls}" style="width:${Math.min(pct,100)}%"></div></div>
      </div>`;
  }).join('');
}
function renderUltimosGastos() {
  const el = document.getElementById('ultimos-gastos');
  const last = [...gastos].sort((a,b) => b.fecha.localeCompare(a.fecha)).slice(0,6);
  if(!last.length) {
    el.innerHTML = '<div style="color:var(--muted); font-size:13px; text-align:center; padding:20px;">Sin gastos aún</div>';
    return;
  }
  el.innerHTML = last.map(g => `
    <div class="gasto-item">
      <div><div>${g.desc}</div><div class="gasto-cat">${g.cat} · ${g.fecha}</div></div>
      <div class="gasto-monto">${fmt(g.monto)}</div>
    </div>`).join('');
}
function renderSemaforo() {
  const total = totalGastos();
  const dia = new Date().getDate();
  const diasMes = 31;
  const ritmo = dia > 0 ? total / dia : 0;
  const proyeccion = ritmo * diasMes;
  document.getElementById('dia-actual').textContent = dia;
  document.getElementById('ritmo-diario').textContent = fmt(ritmo);
  document.getElementById('proyeccion').textContent = fmt(proyeccion);

  const pct = total / INGRESO;
  const circle = document.getElementById('sem-circle');
  const label = document.getElementById('sem-label');
  const sub = document.getElementById('sem-sub');
  if(pct < 0.6) {
    circle.className = 'semaforo-circle sem-verde';
    circle.textContent = '✓';
    label.textContent = 'Bien';
    sub.textContent = 'Gasto controlado';
  } else if(pct < 0.9) {
    circle.className = 'semaforo-circle sem-amarillo';
    circle.textContent = '!';
    label.textContent = 'Atención';
    sub.textContent = 'Más de 60% del ingreso usado';
  } else {
    circle.className = 'semaforo-circle sem-rojo';
    circle.textContent = '✗';
    label.textContent = 'Alerta';
    sub.textContent = 'Cerca del límite';
  }

  const alerts = document.getElementById('sem-alerts');
  const cats = totalPorCat();
  const alertas = Object.keys(PRESUPUESTO).filter(c => cats[c] && cats[c] > PRESUPUESTO[c] * 0.75);
  if(!alertas.length) {
    alerts.innerHTML = '<div class="alert alert-ok"><div class="alert-icon">✅</div><div>Todo dentro del presupuesto</div></div>';
  } else {
    alerts.innerHTML = alertas.slice(0,3).map(c => {
      const pct2 = Math.round((cats[c]/PRESUPUESTO[c])*100);
      const tipo = pct2 > 100 ? 'alert-danger' : 'alert-warn';
      const icon = pct2 > 100 ? '🚨' : '⚠️';
      return `<div class="alert ${tipo}"><div class="alert-icon">${icon}</div><div><strong>${c}</strong>: ${pct2}% del presupuesto usado (${fmt(cats[c])} / ${fmt(PRESUPUESTO[c])})</div></div>`;
    }).join('');
  }
}
function renderConsejos() {
  const consejos = [
    '🥩 Planifica el menú antes de ir al super, no al revés.',
    '⛽ 4 autos = mayor gasto invisible. Registra cada carga.',
    '💊 Pide bioequivalentes en la farmacia. Hasta 60% más barato.',
    '🐕 Compra comida de mascotas en sacos grandes = menor precio por kilo.',
    '🌿 Frutas y verduras: compra directamente en feria para ahorrar 30–40%.',
    '💡 Revisa el plan de tu internet/TV. Puede haber uno más barato.',
    '🏦 Un crédito renegociado puede bajar $50.000–120.000/mes.',
    '🛒 Haz una sola compra grande quincenal. Evita el "sólo voy por una cosa".',
    '🔁 Los gastos comunes tienen palanca: apaga lo que no se usa.',
    '🍕 Un delivery para 8 personas = $35.000–60.000. Eso es 3 días de comida casera.',
  ];
  const hoy = new Date().getDate() % consejos.length;
  const el = document.getElementById('consejos');
  const sel = [consejos[hoy], consejos[(hoy+1)%consejos.length], consejos[(hoy+2)%consejos.length]];
  el.innerHTML = sel.map(c => `<div style="padding:8px 0; border-bottom:1px solid var(--border); font-size:13px; line-height:1.5">${c}</div>`).join('');
}

// =================== MENU ===================
const MENU = {
  1: [
    {dia:'Lunes', almuerzo:'Cazuela de vacuno con papas y arroz', cena:'Sobras de cazuela / sopa', alt:'Estofado de pollo'},
    {dia:'Martes', almuerzo:'Lentejas guisadas con chorizo', cena:'Pan con sobras + ensalada', alt:'Porotos con riendas'},
    {dia:'Miércoles', almuerzo:'Pollo al horno con puré de papas', cena:'Sándwich de pollo desmenuzado', alt:'Pollo a la cacerola'},
    {dia:'Jueves', almuerzo:'Pastel de carne con arroz', cena:'Huevos revueltos + tostadas', alt:'Albóndigas al jugo'},
    {dia:'Viernes', almuerzo:'Pescado al horno con ensalada', cena:'Pizza casera (masa sencilla)', alt:'Caldo de pescado'},
    {dia:'Sábado', almuerzo:'Asado a las brasas (completo)', cena:'Sobras de asado / empanadas', alt:'Costillas al horno'},
    {dia:'Domingo', almuerzo:'Pastel de choclo familiar', cena:'Sopa de fideos / pan con palta', alt:'Charquicán'},
  ],
  2: [
    {dia:'Lunes', almuerzo:'Arroz con leche de coco y pollo', cena:'Ensalada completa + sobras', alt:'Pollo al curry suave'},
    {dia:'Martes', almuerzo:'Porotos granados con mazamorra', cena:'Quesillo con tomate', alt:'Sopa de porotos'},
    {dia:'Miércoles', almuerzo:'Tallarines con salsa de carne', cena:'Sobras de tallarines salteados', alt:'Lasaña'},
    {dia:'Jueves', almuerzo:'Charquicán con huevo frito', cena:'Pan con queso + sopa de sobre', alt:'Puré de porotos blancos'},
    {dia:'Viernes', almuerzo:'Cazuela de vacuno', cena:'Tortilla de papas + ensalada', alt:'Sopa de verduras'},
    {dia:'Sábado', almuerzo:'Empanadas de pino (horneadas)', cena:'Sopapillas con pebre', alt:'Sopaipillas con salsa'},
    {dia:'Domingo', almuerzo:'Pernil al horno con papas doradas', cena:'Sándwich de pernil + ensalada', alt:'Pollo asado'},
  ],
  3: [
    {dia:'Lunes', almuerzo:'Guiso de quinoa con verduras', cena:'Sobras + ensalada', alt:'Arroz con verduras salteadas'},
    {dia:'Martes', almuerzo:'Sopa de ave con fideos', cena:'Tostadas con palta y huevo', alt:'Caldo de pollo espeso'},
    {dia:'Miércoles', almuerzo:'Hígado encebollado con arroz', cena:'Revuelto gramajo', alt:'Pollo con champiñones'},
    {dia:'Jueves', almuerzo:'Lentejas con tocino ahumado', cena:'Pan amasado con mantequilla', alt:'Arvejado con carne'},
    {dia:'Viernes', almuerzo:'Cazuela de pollo', cena:'Sopaipillas + mate', alt:'Sopa crema de zapallo'},
    {dia:'Sábado', almuerzo:'Costillar de cerdo BBQ con ensalada', cena:'Choripanes con pebre', alt:'Asado de cerdo al horno'},
    {dia:'Domingo', almuerzo:'Puchero familiar', cena:'Sopa con sobras del puchero', alt:'Cocido de verduras'},
  ],
  4: [
    {dia:'Lunes', almuerzo:'Pollo al ajillo con papas fritas', cena:'Sobras de pollo + ensalada', alt:'Pollo guisado'},
    {dia:'Martes', almuerzo:'Arroz con leche + cazuela de vacuno', cena:'Pan con sobras', alt:'Tallarines blancos'},
    {dia:'Miércoles', almuerzo:'Tarta de verduras al horno', cena:'Huevos pochés con tostadas', alt:'Quiche de verduras'},
    {dia:'Jueves', almuerzo:'Carne molida con puré', cena:'Sopa de letras + pan', alt:'Albóndigas caseras'},
    {dia:'Viernes', almuerzo:'Empanadas fritas de queso', cena:'Tallarines con mantequilla', alt:'Calzone casero'},
    {dia:'Sábado', almuerzo:'Asado familiar + ensaladas varias', cena:'Completos italianos', alt:'Parrillada mixta'},
    {dia:'Domingo', almuerzo:'Humitas o tamales', cena:'Quesillo con mermelada + mate', alt:'Pastel de papas'},
  ]
};

window.showMenuSemana = function(sem, el) {
  if(el) {
    document.querySelectorAll('#panel-menu .inner-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
  }
  const dias = MENU[sem];
  const hoy = new Date().getDay(); // 0=dom, 1=lun...
  const nombres = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  const hoyNombre = nombres[hoy];
  document.getElementById('menu-dias').innerHTML = dias.map(d => {
    const esHoy = d.dia === hoyNombre && sem === 1;
    return `<div class="dia-card ${esHoy ? 'dia-hoy' : ''}">
      <div class="dia-nombre">${d.dia}${esHoy ? ' — HOY' : ''}</div>
      <div class="dia-comida"><div class="dia-label">Almuerzo</div><div class="dia-plato">${d.almuerzo}</div></div>
      <div class="dia-comida"><div class="dia-label">Cena</div><div class="dia-plato">${d.cena}</div></div>
      <div class="dia-comida"><div class="dia-label">Alternativa</div><div class="dia-alt">${d.alt}</div></div>
    </div>`;
  }).join('');
}

// =================== SUPERMERCADO ===================
const SUPER_ITEMS = {
  quincenal: [
    {n:'Arroz (5 kg)',cat:'Abarrotes'},{n:'Fideos (3 kg)',cat:'Abarrotes'},{n:'Lentejas (2 kg)',cat:'Legumbres'},
    {n:'Porotos (2 kg)',cat:'Legumbres'},{n:'Aceite (3 L)',cat:'Abarrotes'},{n:'Sal (2 kg)',cat:'Abarrotes'},
    {n:'Azúcar (2 kg)',cat:'Abarrotes'},{n:'Harina (5 kg)',cat:'Abarrotes'},{n:'Sopa de sobre (12)',cat:'Abarrotes'},
    {n:'Tomate en lata (6)',cat:'Abarrotes'},{n:'Pollo entero (3)',cat:'Carnes'},{n:'Carne molida (3 kg)',cat:'Carnes'},
    {n:'Vacuno para cazuela (2 kg)',cat:'Carnes'},{n:'Chorizo/longaniza (1 kg)',cat:'Carnes'},
    {n:'Leche (12 L)',cat:'Lácteos'},{n:'Queso (1 kg)',cat:'Lácteos'},{n:'Mantequilla (500g)',cat:'Lácteos'},
    {n:'Huevos (30 u)',cat:'Lácteos'},{n:'Yogur (10 u)',cat:'Lácteos'},
    {n:'Pan de molde (3)',cat:'Panadería'},{n:'Pan marraqueta (diario)',cat:'Panadería'},
    {n:'Café (200g)',cat:'Infusiones'},{n:'Té (50 u)',cat:'Infusiones'},
    {n:'Shampoo familiar',cat:'Aseo personal'},{n:'Papel higiénico (24)',cat:'Aseo personal'},
    {n:'Jabón de manos (3)',cat:'Aseo personal'},{n:'Desodorante (2)',cat:'Aseo personal'},
    {n:'Detergente ropa',cat:'Aseo hogar'},{n:'Lavaplatos',cat:'Aseo hogar'},
    {n:'Multiusos limpieza',cat:'Aseo hogar'},{n:'Escoba/mopa repuesto',cat:'Aseo hogar'},
  ],
  frutver: [
    {n:'Tomates (3 kg)',cat:'Verduras'},{n:'Lechuga (3)',cat:'Verduras'},{n:'Cebollas (3 kg)',cat:'Verduras'},
    {n:'Zanahorias (2 kg)',cat:'Verduras'},{n:'Papas (5 kg)',cat:'Verduras'},{n:'Ajo (1 cabeza)',cat:'Verduras'},
    {n:'Pimentón (4)',cat:'Verduras'},{n:'Choclo (4)',cat:'Verduras'},{n:'Zapallo (1)',cat:'Verduras'},
    {n:'Repollo (1)',cat:'Verduras'},{n:'Manzanas (2 kg)',cat:'Frutas'},{n:'Plátanos (2 kg)',cat:'Frutas'},
    {n:'Naranjas (2 kg)',cat:'Frutas'},{n:'Limones (1 kg)',cat:'Frutas'},{n:'Uvas o frutilla (1 kg)',cat:'Frutas'},
    {n:'Palta (6)',cat:'Frutas'},{n:'Perejil / cilantro',cat:'Hierbas'},{n:'Albahaca',cat:'Hierbas'},
  ],
  mascotas: [
    {n:'Croquetas perro (saco 15kg)',cat:'Perros'},{n:'Latas/sobres perro (12)',cat:'Perros'},
    {n:'Snacks perros (1)',cat:'Perros'},{n:'Champú perro',cat:'Higiene'},
    {n:'Arena para gato (si aplica)',cat:'Gatos'},{n:'Croquetas gato (si aplica)',cat:'Gatos'},
  ]
};
window.showSuperLista = function(tipo, el) {
  if(el) {
    document.querySelectorAll('#panel-supermercado .inner-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
  }
  const cont = document.getElementById('super-lista-content');
  if(tipo === 'extra') {
    cont.innerHTML = `
      <div class="card">
        <div class="card-title">➕ Agregar ítem extra</div>
        <label>Nombre</label><input type="text" id="extra-nombre" placeholder="Ej: Detergente especial">
        <label>Lista</label>
        <select id="extra-lista"><option value="quincenal">Quincenal</option><option value="frutver">Frutas y Verduras</option><option value="mascotas">Mascotas</option></select>
        <button class="btn" onclick="agregarItemSuper()">+ Agregar</button>
      </div>`;
    return;
  }
  const items = SUPER_ITEMS[tipo];
  const cats = [...new Set(items.map(i => i.cat))];
  let html = '<div class="card">';
  html += `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px">
    <div class="card-title" style="margin:0">Lista de compras</div>
    <button class="btn sm secondary" onclick="limpiarSuper('${tipo}')">Limpiar checks</button>
  </div>`;
  cats.forEach(cat => {
    html += `<div style="font-size:11px; color:var(--accent); text-transform:uppercase; letter-spacing:0.8px; margin: 12px 0 6px;">${cat}</div>`;
    items.filter(i => i.cat === cat).forEach((item, idx) => {
      const key = tipo + '_' + item.n;
      const checked = superChecks[key];
      html += `<div class="super-item">
        <div class="super-check ${checked ? 'checked' : ''}" onclick="toggleSuper('${key}', this)">
          ${checked ? '<span style="font-size:11px;color:#0f0f0f;font-weight:700">✓</span>' : ''}
        </div>
        <div class="super-nombre ${checked ? 'done' : ''}">${item.n}</div>
      </div>`;
    });
  });
  html += `<div style="margin-top:12px; font-size:12px; color:var(--muted)">
    Marca cada ítem a medida que lo pones en el carrito. Los checks se guardan automáticamente.
  </div></div>`;
  cont.innerHTML = html;
}
window.toggleSuper = function(key, el) {
  superChecks[key] = !superChecks[key];
  if(superChecks[key]) {
    el.classList.add('checked');
    el.innerHTML = '<span style="font-size:11px;color:#0f0f0f;font-weight:700">✓</span>';
    el.nextElementSibling.classList.add('done');
  } else {
    el.classList.remove('checked');
    el.innerHTML = '';
    el.nextElementSibling.classList.remove('done');
  }
  save();
}
window.limpiarSuper = function(tipo) {
  Object.keys(superChecks).forEach(k => { if(k.startsWith(tipo + '_')) delete superChecks[k]; });
  save();
  const activeTab = document.querySelector('#panel-supermercado .inner-tab.active');
  showSuperLista(tipo, activeTab);
}
window.agregarItemSuper = function() {
  const n = document.getElementById('extra-nombre').value.trim();
  const lista = document.getElementById('extra-lista').value;
  if(!n) return;
  SUPER_ITEMS[lista].push({n, cat:'Extras'});
  document.getElementById('extra-nombre').value = '';
  showSuperLista(lista, null);
}

// =================== LIMPIEZA ===================
const LIMPIEZA_SEMANAL = [
  {z:'Baños (todos)', d:'Limpiar inodoros, lavamanos, duchas y espejos', f:'Lunes'},
  {z:'Cocina completa', d:'Mesones, estufa, horno, refrigerador exterior, pisos', f:'Martes'},
  {z:'Living y comedor', d:'Aspirar, limpiar muebles, limpiar vidrios', f:'Miércoles'},
  {z:'Dormitorio principal', d:'Cambiar sábanas, aspirar, ordenar', f:'Jueves'},
  {z:'Dormitorios hijos', d:'Ordenar, aspirar, limpiar superficies', f:'Viernes'},
  {z:'Pasillos y escaleras', d:'Barrer y fregar pisos', f:'Sábado'},
  {z:'Terrazas / patio', d:'Barrer, ordenar muebles de jardín', f:'Sábado'},
  {z:'Basura general', d:'Vaciar papeleros de cada habitación', f:'Mar, Jue, Sáb'},
];
const LIMPIEZA_MENSUAL = [
  {z:'Refrigerador interior', d:'Sacar todo, limpiar repisas y cajones', f:'1 vez/mes'},
  {z:'Horno interior', d:'Desengrasado profundo', f:'1 vez/mes'},
  {z:'Armarios cocina', d:'Ordenar y limpiar interior de alacenas', f:'1 vez/mes'},
  {z:'Ventanas (todas)', d:'Limpieza con limpia vidrios interior/exterior', f:'1 vez/mes'},
  {z:'Cortinas y visillos', d:'Sacudir o lavar según material', f:'1 vez/mes'},
  {z:'Colchones', d:'Girar, aspirar y airear', f:'1 vez/mes'},
  {z:'Sofás y sillones', d:'Aspirar profundo, limpiar manchas', f:'1 vez/mes'},
  {z:'Bodega / clósets', d:'Organizar y revisar caducidades de ropa', f:'1 vez/mes'},
  {z:'Calefont / caldera', d:'Revisar funcionamiento (llamar técnico si es necesario)', f:'Trimestral'},
  {z:'Canaletas / desagües', d:'Despejar si están tapados', f:'Trimestral'},
];
const RECICLAJE = [
  {z:'Basura general', d:'Bolsa negra, sacar a la calle', f:'Martes, Jueves, Sábado'},
  {z:'Cartón y papel', d:'Aplastar cajas, atar con cordel', f:'Lunes y jueves'},
  {z:'Plástico', d:'Enjuagar botellas, no mezclar con orgánico', f:'Martes y viernes'},
  {z:'Vidrio', d:'Depositar en contenedor verde', f:'Miércoles'},
  {z:'Orgánico', d:'Bolsa separada, idealmente compostaje', f:'Diario'},
];
window.showLimpieza = function(tipo, el) {
  if(el) {
    document.querySelectorAll('#panel-limpieza .inner-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
  } else {
    const first = document.querySelector('#panel-limpieza .inner-tab');
    if(first) first.classList.add('active');
  }
  const data = tipo === 'semanal' ? LIMPIEZA_SEMANAL : tipo === 'mensual' ? LIMPIEZA_MENSUAL : RECICLAJE;
  const cont = document.getElementById('limpieza-content');
  cont.innerHTML = `<div class="card">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px">
      <div class="card-title" style="margin:0">Lista de tareas</div>
      <button class="btn sm secondary" onclick="limpiarLimpieza('${tipo}')">Nuevo ciclo</button>
    </div>
    ${data.map((z,i) => {
      const key = tipo + '_' + i;
      const checked = limpiezaChecks[key];
      const time = limpiezaChecks[key + '_time'];
      return `<div class="limpieza-zona">
        <div class="zona-check ${checked ? 'checked' : ''}" onclick="toggleLimpieza('${key}', this)">
          ${checked ? '<span style="font-size:11px;color:#0f0f0f;font-weight:700">✓</span>' : ''}
        </div>
        <div class="zona-info">
          <div class="zona-nombre" style="${checked ? 'text-decoration:line-through;color:var(--muted)' : ''}">${z.z}</div>
          <div class="zona-detalle">${z.d} ${time ? ' <br><span style="color:var(--accent2); font-size:10px">Realizado el: ' + time + '</span>' : ''}</div>
        </div>
        <div class="zona-freq">${z.f}</div>
      </div>`;
    }).join('')}
    <div style="margin-top:12px; font-size:12px; color:var(--muted)">
      Completadas: <strong>${data.filter((_,i) => limpiezaChecks[tipo+'_'+i]).length}</strong> / ${data.length}
    </div>
  </div>`;
}
window.toggleLimpieza = function(key, el) {
  const now = new Date().toLocaleString('es-CL');
  limpiezaChecks[key] = !limpiezaChecks[key];
  const checked = limpiezaChecks[key];
  
  if(checked) {
    el.classList.add('checked');
    el.innerHTML = '<span style="font-size:11px;color:#0f0f0f;font-weight:700">✓</span>';
    el.nextElementSibling.querySelector('.zona-nombre').style.cssText = 'text-decoration:line-through;color:var(--muted)';
    // Add timestamp
    limpiezaChecks[key + '_time'] = now;
  } else {
    el.classList.remove('checked');
    el.innerHTML = '';
    el.nextElementSibling.querySelector('.zona-nombre').style.cssText = '';
    delete limpiezaChecks[key + '_time'];
  }
  save();
  
  // Refresh the list to show timestamps
  const tipo = key.split('_')[0];
  showLimpieza(tipo, null);
}
window.limpiarLimpieza = function(tipo) {
  const data = tipo === 'semanal' ? LIMPIEZA_SEMANAL : tipo === 'mensual' ? LIMPIEZA_MENSUAL : RECICLAJE;
  data.forEach((_,i) => { delete limpiezaChecks[tipo+'_'+i]; });
  save();
  showLimpieza(tipo, null);
}

// =================== AUTOS ===================
let AUTOS = JSON.parse(localStorage.getItem('casaos_autos_data_v2') || JSON.stringify([
  {nombre:'Riddara', tipo:'Empresa', gastaBencina:true, vtec:'2025-08', revision:'2025-11', seguro:'2025-12'},
  {nombre:'Exeed', tipo:'Personal', gastaBencina:true, vtec:'2025-09', revision:'2025-12', seguro:'2026-01'},
  {nombre:'Gol', tipo:'Personal', gastaBencina:true, vtec:'2025-10', revision:'2026-01', seguro:'2026-02'},
  {nombre:'Kwid', tipo:'Eléctrico', gastaBencina:false, vtec:'2025-07', revision:'2025-10', seguro:'2025-11'},
]));
window.AUTOS = AUTOS;

function saveAutos() {
  localStorage.setItem('casaos_autos_data_v2', JSON.stringify(AUTOS));
}

function getNextDate(lastDateStr) {
  if (!lastDateStr) return '—';
  const d = new Date(lastDateStr + '-01');
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 7);
}

function renderAutos() {
  const grid = document.getElementById('autos-grid');
  grid.innerHTML = AUTOS.map((a,i) => `
    <div class="auto-card">
      <div class="auto-nombre">🚗 ${a.nombre} <span style="font-size:10px; opacity:0.6">(${a.tipo})</span></div>
      <div class="auto-meta">
        <div class="auto-stat">
          <label style="margin:0; font-size:9px">Rev. Técnica (Última):</label>
          <input type="month" value="${a.revision}" onchange="AUTOS[${i}].revision=this.value;saveAutos();renderAutos()" style="padding:2px; font-size:11px">
          <div style="font-size:9px; color:var(--accent2); margin-top:2px">Próxima: ${getNextDate(a.revision)}</div>
        </div>
        <div class="auto-stat">
          <label style="margin:0; font-size:9px">Seguro:</label>
          <input type="month" value="${a.seguro}" onchange="AUTOS[${i}].seguro=this.value;saveAutos();renderAutos()" style="padding:2px; font-size:11px">
        </div>
        <div class="auto-stat">
          <label style="margin:0; font-size:9px">Permiso Circ.:</label>
          <input type="month" value="${a.vtec}" onchange="AUTOS[${i}].vtec=this.value;saveAutos();renderAutos()" style="padding:2px; font-size:11px">
        </div>
      </div>
      <div style="margin-top:8px; font-size:11px; color:var(--muted)">
        ${a.gastaBencina ? '⛽ Combustible: Bencina' : '⚡ Propulsión: Eléctrica'}
      </div>
    </div>
  `).join('');
  renderBencinas();
}
window.agregarBencina = function() {
  const auto = document.getElementById('b-auto').value;
  const monto = parseInt(document.getElementById('b-monto').value)||0;
  const litros = parseFloat(document.getElementById('b-litros').value)||0;
  const fecha = document.getElementById('b-fecha').value || today();
  if(!monto) return;
  bencinas.push({auto, monto, litros, fecha, id: Date.now()});
  save();
  document.getElementById('b-monto').value = '';
  document.getElementById('b-litros').value = '';
  renderBencinas();
}
function renderBencinas() {
  const el = document.getElementById('lista-bencina');
  const total = bencinas.reduce((s,b) => s+b.monto, 0);
  document.getElementById('total-bencina').textContent = fmt(total);
  if(!bencinas.length) { el.innerHTML = '<div class="empty-state" style="padding:20px">Sin registros aún</div>'; return; }
  el.innerHTML = [...bencinas].sort((a,b) => b.fecha.localeCompare(a.fecha)).map(b => `
    <div class="gasto-item">
      <div><div>${b.auto}</div><div class="gasto-cat">${b.litros ? b.litros + 'L · ' : ''}${b.fecha}</div></div>
      <div style="display:flex;align-items:center;gap:8px">
        <div class="gasto-monto">${fmt(b.monto)}</div>
        <button class="gasto-del" onclick="bencinas=bencinas.filter(x=>x.id!=${b.id});save();renderBencinas()">×</button>
      </div>
    </div>`).join('');
}

// =================== FARMACIA ===================
window.agregarFarmacia = function() {
  const desc = document.getElementById('f-desc').value.trim();
  const monto = parseInt(document.getElementById('f-monto').value)||0;
  if(!desc||!monto) return;
  farmaciaGastos.push({desc, monto, fecha: today(), id: Date.now()});
  save();
  document.getElementById('f-desc').value = '';
  document.getElementById('f-monto').value = '';
  renderFarmacia();
  // also add to main gastos
  gastos.push({id: Date.now()+1, desc, monto, cat: 'Farmacia', fecha: today(), notas:''});
  save();
}
window.agregarMed = function() {
  const n = document.getElementById('med-nombre').value.trim();
  if(!n) return;
  meds.push({nombre:n, stock:'ok'});
  save();
  document.getElementById('med-nombre').value = '';
  renderFarmacia();
}
function renderFarmacia() {
  const inv = document.getElementById('farmacia-inventario');
  inv.innerHTML = meds.map((m,i) => `
    <div class="med-item">
      <div class="med-nombre">${m.nombre}</div>
      <div class="med-stock">
        <div class="stock-dot ${m.stock==='ok'?'dot-ok':m.stock==='low'?'dot-low':'dot-out'}"></div>
        <select style="padding:4px 8px; font-size:11px; width:auto" onchange="meds[${i}].stock=this.value;save()">
          <option value="ok" ${m.stock==='ok'?'selected':''}>Hay stock</option>
          <option value="low" ${m.stock==='low'?'selected':''}>Poco</option>
          <option value="out" ${m.stock==='out'?'selected':''}>Sin stock</option>
        </select>
        <button class="gasto-del" onclick="meds.splice(${i},1);save();renderFarmacia()">×</button>
      </div>
    </div>`).join('');

  const lista = document.getElementById('lista-farmacia');
  const total = farmaciaGastos.reduce((s,f) => s+f.monto, 0);
  document.getElementById('total-farmacia').textContent = fmt(total);
  if(!farmaciaGastos.length) { lista.innerHTML = '<div class="empty-state" style="padding:20px">Sin registros</div>'; return; }
  lista.innerHTML = [...farmaciaGastos].sort((a,b) => b.fecha.localeCompare(a.fecha)).map(f => `
    <div class="gasto-item">
      <div><div>${f.desc}</div><div class="gasto-cat">${f.fecha}</div></div>
      <div style="display:flex;align-items:center;gap:8px">
        <div class="gasto-monto">${fmt(f.monto)}</div>
        <button class="gasto-del" onclick="farmaciaGastos=farmaciaGastos.filter(x=>x.id!=${f.id});save();renderFarmacia()">×</button>
      </div>
    </div>`).join('');
}

// =================== INIT ===================
document.addEventListener('DOMContentLoaded', () => {
  const gFecha = document.getElementById('g-fecha');
  const bFecha = document.getElementById('b-fecha');
  if (gFecha) gFecha.value = today();
  if (bFecha) bFecha.value = today();
  
  renderDashboard();
  renderGastos();
  renderFarmacia();
  renderAutos();
  showMenuSemana(1, null);
  showSuperLista('quincenal', null);
  showLimpieza('semanal', null);
  updateHeader();
});
