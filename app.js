'use strict';
/* =====================================================================
   Opportunity Engine — MVP (local, deterministic, no paid APIs)
   Sections: registry → sample data → store → engines → AI layer →
             renderers → bootstrap
   ===================================================================== */

/* ---------------- Utils ---------------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function uid(){ return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function toNum(v){ if (typeof v === 'number') return v; const n = parseFloat(v); return isNaN(n) ? 0 : n; }
function isMissing(v){ return v === undefined || v === null || v === ''; }
function round2(n){ return Math.round((n + Number.EPSILON) * 100) / 100; }
function money(n){ return '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function pct(n){ return Number(n || 0).toFixed(1) + '%'; }
function slug(s){ return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }
function toast(msg){
  const root = $('#toastRoot');
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  root.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 2600);
}

/* ---------------- Category registry (vehicles first, extensible) ---------------- */
const CATEGORIES = {
  vehicle: {
    id: 'vehicle', name: 'Used Vehicles', icon: '🚗',
    requiredKeys: ['year','make','model','mileage','titleStatus','condition','listingPrice'],
    fields: [
      { key:'year', label:'Year', type:'number', required:true, reportMissing:false, help:'Model year' },
      { key:'make', label:'Make', type:'text', required:true, reportMissing:false },
      { key:'model', label:'Model', type:'text', required:true, reportMissing:false },
      { key:'trim', label:'Trim', type:'text', required:false, reportMissing:false },
      { key:'mileage', label:'Mileage', type:'number', unit:'miles', required:true, reportMissing:false },
      { key:'vin', label:'VIN', type:'text', required:false, reportMissing:true },
      { key:'exteriorColor', label:'Color', type:'text', required:false, reportMissing:false },
      { key:'transmission', label:'Transmission', type:'select', options:['Automatic','Manual','CVT'], required:false, reportMissing:true },
      { key:'fuelType', label:'Fuel', type:'select', options:['Gasoline','Diesel','Hybrid','Electric'], required:false, reportMissing:true },
      { key:'drivetrain', label:'Drivetrain', type:'select', options:['FWD','RWD','AWD','4WD'], required:false, reportMissing:true },
      { key:'bodyType', label:'Body', type:'select', options:['Sedan','SUV','Truck','Coupe','Hatchback','Van'], required:false, reportMissing:true },
      { key:'titleStatus', label:'Title status', type:'select', options:['Clean','Salvage','Rebuilt','Lien'], required:true, reportMissing:false },
      { key:'condition', label:'Condition', type:'select', options:['Excellent','Good','Fair','Poor'], required:true, reportMissing:false },
      { key:'sellerType', label:'Seller', type:'select', options:['Dealer','Private'], required:false, reportMissing:true },
      { key:'listingPrice', label:'Listing price', type:'currency', required:true, reportMissing:false },
      { key:'locationZip', label:'ZIP', type:'text', required:false, reportMissing:false },
      { key:'locationCity', label:'City', type:'text', required:false, reportMissing:false },
      { key:'locationState', label:'State', type:'text', required:false, reportMissing:false },
      { key:'locationRegion', label:'Region', type:'text', required:false, reportMissing:false },
      { key:'listingUrl', label:'Listing URL', type:'url', required:false, reportMissing:false },
      { key:'listingDate', label:'Listing date', type:'date', required:false, reportMissing:false },
    ]
  },
  electronics: {
    id: 'electronics', name: 'Electronics & Gear', icon: '💻',
    requiredKeys: ['brand','model','condition','listingPrice'],
    fields: [
      { key:'brand', label:'Brand', type:'text', required:true, reportMissing:false },
      { key:'model', label:'Model', type:'text', required:true, reportMissing:false },
      { key:'spec', label:'Spec / Storage', type:'text', required:false, reportMissing:true },
      { key:'serialOrSku', label:'Serial / SKU', type:'text', required:false, reportMissing:true },
      { key:'condition', label:'Condition', type:'select', options:['New','Open Box','Excellent','Good','Fair','For Parts'], required:true, reportMissing:false },
      { key:'sellerType', label:'Seller', type:'select', options:['Retailer','Private','Refurbisher'], required:false, reportMissing:true },
      { key:'listingPrice', label:'Listing price', type:'currency', required:true, reportMissing:false },
      { key:'locationCity', label:'City', type:'text', required:false, reportMissing:false },
      { key:'locationState', label:'State', type:'text', required:false, reportMissing:false },
      { key:'locationRegion', label:'Region', type:'text', required:false, reportMissing:false },
      { key:'listingUrl', label:'Listing URL', type:'url', required:false, reportMissing:false },
      { key:'listingDate', label:'Listing date', type:'date', required:false, reportMissing:false },
    ]
  },
  gym_equipment: {
    id: 'gym_equipment', name: 'Gym Equipment', icon: '🏋️',
    requiredKeys: ['brand','equipmentType','condition','listingPrice'],
    fields: [
      { key:'brand', label:'Brand', type:'text', required:true, reportMissing:false },
      { key:'equipmentType', label:'Equipment type', type:'text', required:true, reportMissing:false },
      { key:'weightOrSpec', label:'Weight / Spec', type:'text', required:false, reportMissing:true },
      { key:'condition', label:'Condition', type:'select', options:['New','Like New','Good','Fair','For Parts'], required:true, reportMissing:false },
      { key:'sellerType', label:'Seller', type:'select', options:['Retailer','Gym Liquidator','Private'], required:false, reportMissing:true },
      { key:'listingPrice', label:'Listing price', type:'currency', required:true, reportMissing:false },
      { key:'locationCity', label:'City', type:'text', required:false, reportMissing:false },
      { key:'locationState', label:'State', type:'text', required:false, reportMissing:false },
      { key:'locationRegion', label:'Region', type:'text', required:false, reportMissing:false },
      { key:'listingUrl', label:'Listing URL', type:'url', required:false, reportMissing:false },
      { key:'listingDate', label:'Listing date', type:'date', required:false, reportMissing:false },
    ]
  },
  mechanical_watches: {
    id: 'mechanical_watches', name: 'Mechanical Watches', icon: '⌚',
    requiredKeys: ['brand','model','reference','condition','listingPrice'],
    fields: [
      { key:'brand', label:'Brand', type:'text', required:true, reportMissing:false },
      { key:'model', label:'Model', type:'text', required:true, reportMissing:false },
      { key:'reference', label:'Reference #', type:'text', required:true, reportMissing:true },
      { key:'movement', label:'Movement', type:'select', options:['Automatic','Manual Wind'], required:false, reportMissing:true },
      { key:'boxAndPapers', label:'Box & Papers', type:'select', options:['Full Set','Box Only','Watch Only'], required:false, reportMissing:true },
      { key:'condition', label:'Condition', type:'select', options:['Unworn','Mint','Good','Fair'], required:true, reportMissing:false },
      { key:'listingPrice', label:'Listing price', type:'currency', required:true, reportMissing:false },
      { key:'locationCity', label:'City', type:'text', required:false, reportMissing:false },
      { key:'locationState', label:'State', type:'text', required:false, reportMissing:false },
      { key:'listingUrl', label:'Listing URL', type:'url', required:false, reportMissing:false },
      { key:'listingDate', label:'Listing date', type:'date', required:false, reportMissing:false },
    ]
  }
};
function cat(id){ return CATEGORIES[id] || CATEGORIES.vehicle; }
function fieldDef(key, categoryId){ return (cat(categoryId).fields || []).find(f => f.key === key); }
function fieldLabel(key, categoryId){ const f = fieldDef(key, categoryId); return f ? f.label : key; }

/* ---------------- Sample data (clearly flagged, never "verified") ---------------- */
function sampleOpp(id, o){
  return Object.assign({
    id, categoryId:'vehicle', createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
    status:'new', source:{ type:'sample' }, notes:'', costInputs:null,
  }, o, { source: Object.assign({ type:'sample' }, o.source || {}) });
}
function buildSamples(){
  const now = new Date().toISOString();
  const opps = [
    sampleOpp('s1', { title:'2018 Toyota Camry SE', status:'watch',
      listing:{ year:2018, make:'Toyota', model:'Camry', trim:'SE', mileage:48500, vin:'4T1B11HK4JU512345', exteriorColor:'Silver', transmission:'Automatic', fuelType:'Gasoline', drivetrain:'FWD', bodyType:'Sedan', titleStatus:'Clean', condition:'Good', sellerType:'Dealer', listingPrice:17900, locationZip:'97201', locationCity:'Portland', locationState:'OR', locationRegion:'Pacific NW', listingDate:'2026-12-01' },
      notes:'Sample listing — replace with a real one.' }),
    sampleOpp('s2', { title:'2018 Toyota Camry SE', status:'new',
      listing:{ year:2018, make:'Toyota', model:'Camry', trim:'SE', mileage:52000, transmission:'Automatic', fuelType:'Gasoline', drivetrain:'FWD', bodyType:'Sedan', titleStatus:'Clean', condition:'Good', sellerType:'Private', listingPrice:16400, locationZip:'43215', locationCity:'Columbus', locationState:'OH', locationRegion:'Midwest', listingDate:'2026-12-03' },
      notes:'Sample — private seller, lower asking price.' }),
    sampleOpp('s3', { title:'2018 Toyota Camry SE', status:'new',
      listing:{ year:2018, make:'Toyota', model:'Camry', trim:'LE', mileage:61200, transmission:'Automatic', fuelType:'Gasoline', drivetrain:'FWD', bodyType:'Sedan', titleStatus:'Clean', condition:'Fair', sellerType:'Dealer', listingPrice:15200, locationZip:'30303', locationCity:'Atlanta', locationState:'GA', locationRegion:'Southeast', listingDate:'2026-12-04' },
      notes:'Sample — higher mileage, Fair condition.' }),
    sampleOpp('s4', { title:'2018 Toyota Camry SE', status:'new',
      listing:{ year:2018, make:'Toyota', model:'Camry', trim:'SE', mileage:45000, transmission:'Automatic', fuelType:'Gasoline', drivetrain:'FWD', bodyType:'Sedan', titleStatus:'Clean', condition:'Good', sellerType:'Dealer', listingPrice:18700, locationZip:'02108', locationCity:'Boston', locationState:'MA', locationRegion:'Northeast', listingDate:'2026-12-05' },
      notes:'Sample — Northeast pricing tends higher.' }),
    sampleOpp('s5', { title:'2019 Honda CR-V EX', status:'watch',
      listing:{ year:2019, make:'Honda', model:'CR-V', trim:'EX', mileage:33000, vin:'5J6RW2H88KL012345', exteriorColor:'White', transmission:'CVT', fuelType:'Gasoline', drivetrain:'AWD', bodyType:'SUV', titleStatus:'Clean', condition:'Excellent', sellerType:'Dealer', listingPrice:24900, locationZip:'75201', locationCity:'Dallas', locationState:'TX', locationRegion:'Southwest', listingDate:'2026-12-02' },
      notes:'Sample listing.' }),
    sampleOpp('s6', { title:'2019 Honda CR-V EX', status:'new',
      listing:{ year:2019, make:'Honda', model:'CR-V', trim:'EX', mileage:41500, transmission:'CVT', fuelType:'Gasoline', drivetrain:'AWD', bodyType:'SUV', titleStatus:'Clean', condition:'Good', sellerType:'Private', listingPrice:22400, locationZip:'60601', locationCity:'Chicago', locationState:'IL', locationRegion:'Midwest', listingDate:'2026-12-06' },
      notes:'Sample listing.' }),
  ];
  const benchmarks = [
    { id:'b1', opportunityId:'s1', kind:'market_retail', value:19900, source:'Sample data (not verified)', suppliedBy:'sample', verified:false, note:'Example benchmark. Replace with your own research.', retrievedAt:now },
    { id:'b2', opportunityId:'s5', kind:'market_retail', value:25800, source:'Sample data (not verified)', suppliedBy:'sample', verified:false, note:'Example benchmark. Replace with your own research.', retrievedAt:now },
    { id:'b3', opportunityId:'s3', kind:'market_retail', value:18200, source:'Sample data (not verified)', suppliedBy:'sample', verified:false, note:'Example benchmark. Replace with your own research.', retrievedAt:now },
  ];
  return { opps, benchmarks };
}

/* ---------------- Store (per-user profiles) ---------------- */
const LS_KEY_PREFIX = 'oe_v2';
const LS_PROFILES_KEY = 'oe_profiles_v1';
const LS_ACTIVE_PROFILE_KEY = 'oe_active_profile_v1';

function getProfiles(){
  try {
    const arr = JSON.parse(localStorage.getItem(LS_PROFILES_KEY) || '["default"]');
    return Array.isArray(arr) && arr.length ? arr : ['default'];
  } catch { return ['default']; }
}
function getActiveProfile(){
  try { return localStorage.getItem(LS_ACTIVE_PROFILE_KEY) || 'default'; } catch { return 'default'; }
}
function profileKey(profile){
  return profile === 'default' ? LS_KEY_PREFIX : `${LS_KEY_PREFIX}:${profile}`;
}
let activeProfile = getActiveProfile();
function defaultState(){
  return {
    opportunities: [], benchmarks: [], prefs: { taxRate: 0.065 },
    seeded: false, selectedOppId: null, compareIds: [], activeTab: 'scanner', trackerFilter: 'all',
  };
}
let state = loadState();
function loadState(){
  try { const raw = localStorage.getItem(profileKey(activeProfile)); if (raw){ return Object.assign(defaultState(), JSON.parse(raw)); } } catch(e){}
  return defaultState();
}
function saveState(){ try { localStorage.setItem(profileKey(activeProfile), JSON.stringify(state)); } catch(e){} }
function switchProfile(name){
  const clean = String(name || '').trim().replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() || 'default';
  const profiles = getProfiles();
  if (!profiles.includes(clean)) {
    profiles.push(clean);
    try { localStorage.setItem(LS_PROFILES_KEY, JSON.stringify(profiles)); } catch {}
  }
  activeProfile = clean;
  try { localStorage.setItem(LS_ACTIVE_PROFILE_KEY, clean); } catch {}
  state = loadState();
  compareMode = false;
  pendingExtract = null;
}
function deleteOpportunity(id){
  state.opportunities = state.opportunities.filter(o => o.id !== id);
  state.benchmarks = state.benchmarks.filter(b => b.opportunityId !== id);
  state.compareIds = state.compareIds.filter(cid => cid !== id);
  if (state.selectedOppId === id) {
    state.selectedOppId = state.opportunities[0] ? state.opportunities[0].id : null;
  }
  saveState();
}
function seedIfNeeded(){
  state.seeded = true;
}
const STATE_TAX_RATES = {
  AL:0.02, AK:0, AZ:0.056, AR:0.065, CA:0.0725, CO:0.029, CT:0.0635, DE:0, FL:0.06, GA:0.066,
  HI:0.04, ID:0.06, IL:0.0625, IN:0.07, IA:0.05, KS:0.065, KY:0.06, LA:0.0445, ME:0.055, MD:0.06,
  MA:0.0625, MI:0.06, MN:0.06875, MS:0.05, MO:0.04225, MT:0, NE:0.055, NV:0.0685, NH:0, NJ:0.06625,
  NM:0.04, NY:0.04, NC:0.03, ND:0.05, OH:0.0575, OK:0.0325, OR:0, PA:0.06, RI:0.07, SC:0.05,
  SD:0.04, TN:0.07, TX:0.0625, UT:0.0485, VT:0.06, VA:0.0415, WA:0.065, WV:0.06, WI:0.05, WY:0.04
};

function defaultCostInputs(){
  return { taxRate: state.prefs.taxRate, registrationFee: 0, documentationFee: 0, transportation: 0, inspection: 0, repairs: 0,
           financing: { used:false, downPayment:0, apr:6.5, termMonths:60 } };
}
function costInputsFor(opp){ return opp.costInputs || defaultCostInputs(); }
function benchmarkFor(opp){ return state.benchmarks.find(b => b.opportunityId === opp.id) || null; }
function oppById(id){ return state.opportunities.find(o => o.id === id) || null; }
function addOpportunity(opp){
  opp.id = opp.id || uid();
  opp.createdAt = opp.createdAt || new Date().toISOString();
  opp.updatedAt = new Date().toISOString();
  opp.categoryId = opp.categoryId || 'vehicle';
  opp.costInputs = opp.costInputs || defaultCostInputs();
  state.opportunities.unshift(opp);
  saveState();
  return opp;
}
function saveBenchmark(oppId, kind, value, source, note){
  const existing = state.benchmarks.find(b => b.opportunityId === oppId);
  const b = {
    id: existing ? existing.id : uid(),
    opportunityId: oppId, kind, value: toNum(value), source,
    suppliedBy:'user', verified:false, note: note || '',
    retrievedAt: new Date().toISOString(),
  };
  if (existing) Object.assign(existing, b); else state.benchmarks.push(b);
  saveState();
}
function removeBenchmark(oppId){ state.benchmarks = state.benchmarks.filter(b => b.opportunityId !== oppId); saveState(); }

/* =====================================================================
   Cost engine — pure & deterministic (see DATA-MODEL.md §4)
   ===================================================================== */
const CostEngine = {
  compute(opp, ci){
    ci = ci || defaultCostInputs();
    const price = toNum(opp.listing.listingPrice);
    const rate = ci.taxRate == null ? state.prefs.taxRate : toNum(ci.taxRate);
    const taxAmount = round2(price * rate);
    const registration = toNum(ci.registrationFee);
    const documentation = toNum(ci.documentationFee);
    const transportation = toNum(ci.transportation);
    const inspection = toNum(ci.inspection);
    const repairs = toNum(ci.repairs);

    let financing = null;
    if (ci.financing && ci.financing.used){
      const down = toNum(ci.financing.downPayment);
      const apr = toNum(ci.financing.apr);
      const term = Math.max(0, Math.round(toNum(ci.financing.termMonths)));
      const amountFinanced = Math.max(0, price - down);
      const r = apr / 100 / 12;
      const monthly = term > 0 ? (r === 0 ? amountFinanced / term : amountFinanced * r * Math.pow(1 + r, term) / (Math.pow(1 + r, term) - 1)) : 0;
      const totalInterest = round2(Math.max(0, monthly * term - amountFinanced));
      financing = { used:true, downPayment: down, apr, termMonths: term, amountFinanced: round2(amountFinanced), monthlyPayment: round2(monthly), totalInterest };
    }

    const total = round2(price + taxAmount + registration + documentation + transportation + inspection + repairs + (financing ? financing.totalInterest : 0));
    return {
      purchasePrice: price,
      salesTax: { rate, amount: taxAmount, assumption: 'Sales tax at ' + (rate * 100).toFixed(2) + '% (changeable)' },
      registrationFee: registration, documentationFee: documentation,
      transportation, inspection, repairs, financing,
      totalAcquisitionCost: total,
    };
  }
};

/* =====================================================================
   Analysis engine — verdict, confidence, assumptions, missing, explain
   ===================================================================== */
const VERDICT = {
  positive_margin: { label:'Positive margin', cls:'pos', mark:'▲' },
  thin_margin:     { label:'Thin margin', cls:'thin', mark:'◆' },
  negative_margin: { label:'Negative margin', cls:'neg', mark:'▼' },
  insufficient_data: { label:'Insufficient data', cls:'nodata', mark:'—' },
};
const AnalysisEngine = {
  analyze(opp, benchmark){
    const ci = costInputsFor(opp);
    const cost = CostEngine.compute(opp, ci);
    const c = cat(opp.categoryId);
    const missing = this.missingData(opp, c);
    const assumptions = this.assumptions(cost, ci);
    const explanations = this.explanations(opp, cost, benchmark);
    const conf = this.confidence(opp, c, benchmark);

    let delta = null, deltaPct = null, verdict = 'insufficient_data';
    if (benchmark){
      delta = round2(benchmark.value - cost.totalAcquisitionCost);
      deltaPct = cost.totalAcquisitionCost > 0 ? (delta / cost.totalAcquisitionCost) * 100 : 0;
      if (delta > 0 && deltaPct >= 8) verdict = 'positive_margin';
      else if (delta > 0 && deltaPct < 8) verdict = 'thin_margin';
      else verdict = 'negative_margin';
    }
    return { opportunityId: opp.id, cost, benchmark, delta, deltaPct, verdict,
             confidence: conf.level, confidenceScore: conf.score, confidenceReasons: conf.reasons,
             assumptions, missingData: missing, explanations };
  },
  missingData(opp, c){
    const out = [];
    (c.fields || []).forEach(f => {
      const v = opp.listing[f.key];
      if (!isMissing(v)) return;
      if (f.required || f.reportMissing) out.push({ label: f.label, required: f.required, help: f.help });
    });
    return out;
  },
  assumptions(cost, ci){
    const a = [];
    a.push('Sales tax rate used: ' + (cost.salesTax.rate * 100).toFixed(2) + '% (edit in the cost form)');
    if (cost.financing && cost.financing.used){
      a.push('Financing: ' + cost.financing.apr.toFixed(2) + '% APR over ' + cost.financing.termMonths + ' months, ' + money(cost.financing.downPayment) + ' down');
    } else {
      a.push('No financing included — add it to see interest as an acquisition cost');
    }
    a.push('Fees, transportation, inspection and repairs are your own estimates; the app never guesses them');
    return a;
  },
  confidence(opp, c, benchmark){
    let score = 100; const reasons = [];
    (c.fields || []).forEach(f => {
      const v = opp.listing[f.key];
      if (isMissing(v)){
        if (f.required){ score -= 6; reasons.push('missing ' + f.label); }
        else if (f.reportMissing){ score -= 3; reasons.push('missing ' + f.label); }
      }
    });
    if (!benchmark){ score -= 40; reasons.push('no benchmark supplied'); }
    else if (!benchmark.verified){ score -= 30; reasons.push('benchmark not independently verified'); }
    score = Math.max(0, Math.min(100, score));
    const level = score >= 80 ? 'high' : score >= 55 ? 'medium' : 'low';
    return { score, level, reasons };
  },
  explanations(opp, cost, benchmark){
    const e = [];
    e.push({ label:'Purchase price', detail: money(cost.purchasePrice) + ' — you entered this' });
    e.push({ label:'Sales tax', detail: money(cost.salesTax.amount) + ' = ' + money(cost.purchasePrice) + ' × ' + (cost.salesTax.rate * 100).toFixed(2) + '%' });
    if (cost.registrationFee) e.push({ label:'Registration', detail: money(cost.registrationFee) + ' — your estimate' });
    if (cost.documentationFee) e.push({ label:'Doc fee', detail: money(cost.documentationFee) + ' — your estimate' });
    if (cost.transportation) e.push({ label:'Transportation', detail: money(cost.transportation) + ' — your estimate' });
    if (cost.inspection) e.push({ label:'Inspection', detail: money(cost.inspection) + ' — your estimate' });
    if (cost.repairs) e.push({ label:'Repairs', detail: money(cost.repairs) + ' — your estimate' });
    if (cost.financing && cost.financing.used){
      e.push({ label:'Interest', detail: money(cost.financing.totalInterest) + ' = ' + money(cost.financing.monthlyPayment) + '/mo × ' + cost.financing.termMonths + ' − ' + money(cost.financing.amountFinanced) });
    }
    e.push({ label:'Total cost', detail: money(cost.totalAcquisitionCost) });
    if (benchmark){
      e.push({ label:'Benchmark', detail: money(benchmark.value) + ' — ' + benchmark.source + (benchmark.verified ? ' (verified)' : ' (not verified)') });
      e.push({ label:'Margin', detail: money(benchmark.value - cost.totalAcquisitionCost) });
    } else {
      e.push({ label:'Benchmark', detail:'None supplied — add one to see the margin' });
    }
    return e;
  }
};

/* =====================================================================
   Spread engine — geographic aggregation over stored/sample listings
   ===================================================================== */
const SpreadEngine = {
  forModel(make, model){
    const opps = state.opportunities.filter(o => o.listing.make === make && o.listing.model === model && !isMissing(o.listing.listingPrice));
    const byRegion = {};
    opps.forEach(o => {
      const region = o.listing.locationRegion || o.listing.locationState || 'Unspecified';
      (byRegion[region] = byRegion[region] || []).push(toNum(o.listing.listingPrice));
    });
    const regions = Object.keys(byRegion).map(r => {
      const prices = byRegion[r];
      const sum = prices.reduce((a,b) => a + b, 0);
      return { region: r, listingCount: prices.length, minPrice: Math.min.apply(null, prices), maxPrice: Math.max.apply(null, prices), avgPrice: round2(sum / prices.length) };
    }).sort((a,b) => a.avgPrice - b.avgPrice);
    let spread = 0, bestRegion = null;
    if (regions.length >= 2){
      const minAvg = regions[0].avgPrice, maxAvg = regions[regions.length - 1].avgPrice;
      spread = round2(maxAvg - minAvg);
      bestRegion = regions[0].region;
    }
    return { make, model, regions, spread, bestRegion };
  },
  models(){
    const seen = {};
    state.opportunities.forEach(o => {
      if (!isMissing(o.listing.make) && !isMissing(o.listing.model)){
        const k = o.listing.make + '|' + o.listing.model;
        if (!seen[k]) seen[k] = { make: o.listing.make, model: o.listing.model };
      }
    });
    return Object.values(seen);
  }
};

/* =====================================================================
   AI layer — local, swappable (see ARCHITECTURE.md §7)
   Implemented with deterministic heuristics in the MVP; same interface a
   hosted/on-device model would implement later.
   ===================================================================== */
const LocalExtractor = {
  extract(text, sourceUrl){
    const raw = String(text || '');
    const urlMatch = raw.match(/https?:\/\/[^\s]+/i);
    const detectedUrl = sourceUrl || (urlMatch ? urlMatch[0] : null);
    const t = raw.replace(/https?:\/\/[^\s]+/gi, m => ' ' + m.replace(/[\/_-]+/g, ' ') + ' ');
    const catInfo = classify(t);
    const fields = {};
    const put = (k, v, conf) => { fields[k] = { value: v, confidence: conf || 0.7 }; };
    if (detectedUrl) put('listingUrl', detectedUrl, 0.99);
    if (/carmax\.com|carvana\.com|autotrader\.com|cars\.com|cargurus\.com|\bdealer\b/i.test(detectedUrl || raw)) {
      put('sellerType', 'Dealer', 0.9);
    } else if (/private\s*party|private\s*seller/i.test(raw)) {
      put('sellerType', 'Private', 0.85);
    }
    if (/\bclean\s*title\b/i.test(raw)) put('titleStatus', 'Clean', 0.85);
    else if (/\bsalvage\b/i.test(raw)) put('titleStatus', 'Salvage', 0.85);
    else if (/\brebuilt\b/i.test(raw)) put('titleStatus', 'Rebuilt', 0.85);
    else if (/\blien\b/i.test(raw)) put('titleStatus', 'Lien', 0.85);

    const tNoCopyright = t.replace(/(?:©|copyright)\s*(?:19|20)\d{2}/gi, ' ');
    const y = tNoCopyright.match(/\b(19\d{2}|20[0-3]\d)\b/);
    if (y) put('year', parseInt(y[0], 10), 0.9);
    const shipM = raw.match(/\$\s?([0-9,]+)\s+shipping/i);
    const shippingCost = shipM ? parseFloat(shipM[1].replace(/,/g, '')) : 0;
    const priceCandidates = [...raw.matchAll(/\$\s?([1-9][0-9,]{2,8})(?:\.\d{2})?(?!\s*(?:shipping|\/mo\b|per\s*mo|month\b))/gi)]
      .map(m => parseFloat(m[1].replace(/,/g, '')))
      .filter(n => !Number.isNaN(n));
    if (priceCandidates.length) put('listingPrice', priceCandidates[0], 0.85);
    const m = t.match(/([0-9][0-9,]*)\s*(k\b)?\s*(miles|mile|mi\b)/i);
    if (m) {
      let miles = parseInt(m[1].replace(/,/g,''), 10);
      if (m[2] && miles < 1000) miles *= 1000;
      put('mileage', miles, 0.85);
    }
    const v = raw.match(/\b[A-HJ-NPR-Z0-9]{17}\b/);
    if (v) put('vin', v[0], 0.95);

    const STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
    const cityComma = raw.match(/(?:in|from)\s+(?:CarMax\s+)?([A-Z][A-Za-z.\s]{1,24}?),\s*([A-Z]{2})\b/);
    const citySpace = raw.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\b/);
    if (cityComma && STATES.includes(cityComma[2])) {
      put('locationCity', cityComma[1].replace(/^(?:in|from|CarMax)\s+/i, '').trim(), 0.85);
      put('locationState', cityComma[2], 0.85);
    } else if (citySpace) {
      put('locationCity', citySpace[1].trim(), 0.75);
      put('locationState', citySpace[2], 0.8);
    } else {
      for (const s of STATES){ if (new RegExp('\\b' + s + '\\b').test(t)){ put('locationState', s, 0.7); break; } }
    }
    if (fields.locationCity || fields.locationState) {
      put('locationRegion', [fields.locationCity && fields.locationCity.value, fields.locationState && fields.locationState.value].filter(Boolean).join(', '), 0.8);
    }

    if (catInfo.categoryId === 'vehicle') {
      const MAKES = ['Toyota','Honda','Ford','Chevrolet','BMW','Mercedes-Benz','Audi','Tesla','Nissan','Hyundai','Kia','Subaru','Jeep','Ram','GMC','Volkswagen','Mazda','Lexus','Volvo','Porsche','Acura','Buick','Cadillac','Chrysler','Dodge','Genesis','Infiniti','Land Rover','Lincoln','Mini','Mitsubishi','Rivian'];
      for (const mk of MAKES){
        const re = new RegExp('\\b' + mk.replace('-', '[-\\s]?') + '\\b(?:\\s+(Model\\s+[A-Za-z0-9]+|[A-Za-z0-9-]+))?', 'i');
        const hit = t.match(re);
        if (hit){
          put('make', mk, 0.85);
          if (hit[1] && !/^(19|20)\d{2}$/.test(hit[1])) put('model', hit[1], 0.75);
          break;
        }
      }
    } else if (catInfo.categoryId === 'mechanical_watches') {
      const W_BRANDS = ['Grand Seiko','Rolex','Omega','Tudor','Seiko','Cartier','Breitling','Patek Philippe','Audemars Piguet'];
      for (const wb of W_BRANDS) {
        const hit = t.match(new RegExp('\\b' + wb + '\\b(?:\\s+([A-Za-z0-9-]+(?:\\s+[A-Za-z0-9-]+)?))?', 'i'));
        if (hit) {
          put('brand', wb, 0.85);
          if (hit[1]) put('model', hit[1], 0.75);
          break;
        }
      }
      const ref = raw.match(/\b(\d{5,6}[A-Z]?|\d{3}\.\d{2}\.\d{2}\.\d{2}\.\d{2}\.\d{3}|S[A-Z]{2,3}\d{3,4})\b/);
      if (ref) put('reference', ref[1], 0.85);
      if (/\bmanual\s*wind\b/i.test(raw)) put('movement', 'Manual Wind', 0.85);
      else if (/\bautomatic\b/i.test(raw)) put('movement', 'Automatic', 0.85);
      if (/\bfull\s*set\b|\bbox\s*(?:and|&)\s*papers\b/i.test(raw)) put('boxAndPapers', 'Full Set', 0.85);
      else if (/\bwatch\s*only\b/i.test(raw)) put('boxAndPapers', 'Watch Only', 0.85);
    } else if (catInfo.categoryId === 'gym_equipment') {
      const G_BRANDS = ['Rogue','Concept2','Peloton','Bowflex','Rep','Kettlebell Kings','Titan'];
      for (const gb of G_BRANDS) {
        const hit = t.match(new RegExp('\\b' + gb + '\\b(?:\\s+([A-Za-z0-9+-]+(?:\\s+[A-Za-z0-9+-]+)?))?', 'i'));
        if (hit) {
          put('brand', gb, 0.85);
          if (hit[1]) put('equipmentType', hit[1], 0.75);
          break;
        }
      }
    } else if (catInfo.categoryId === 'electronics') {
      const E_BRANDS = ['Apple','MacBook','iPhone','iPad','Sony','NVIDIA','LG','Canon','Nikon','Fujifilm'];
      for (const eb of E_BRANDS) {
        const hit = t.match(new RegExp('\\b' + eb + '\\b(?:\\s+([A-Za-z0-9-]+(?:\\s+[A-Za-z0-9-]+)?))?', 'i'));
        if (hit) {
          put('brand', /^(MacBook|iPhone|iPad)$/i.test(eb) ? 'Apple' : eb, 0.85);
          put('model', /^(MacBook|iPhone|iPad)$/i.test(eb) ? (eb + (hit[1] ? ' ' + hit[1] : '')) : (hit[1] || eb), 0.75);
          break;
        }
      }
    }

    const title = [
      fields.year && fields.year.value,
      fields.make && fields.make.value,
      fields.brand && fields.brand.value,
      fields.model && fields.model.value,
      fields.equipmentType && fields.equipmentType.value,
    ].filter(Boolean).join(' ');
    return {
      categoryId: catInfo.categoryId,
      title: title || (detectedUrl ? new URL(detectedUrl).hostname + ' listing' : 'Untitled listing'),
      fields,
      shippingCost,
      note: 'Parsed on-device' + (detectedUrl ? ' (URL + page text)' : '') + '. Review and correct any missing fields before saving.',
    };
  }
};
function classify(text){
  const t = String(text || '').toLowerCase();
  if (/(carmax\.com|carvana\.com|autotrader\.com|cargurus\.com|cars\.com|\bvin\b|\bmileage\b|\bmiles\b|\bodometer\b|\bsedan\b|\bsuv\b|\btruck\b|\bclean\s*title\b|\bsalvage\b|\btoyota\b|\bhonda\b|\bford\b|\bchevrolet\b|\bbmw\b|\bsubaru\b|\btesla\b|\bhyundai\b|\bkia\b|\bmazda\b|\bjeep\b|\bmercedes\b)/.test(t)) {
    return { categoryId: 'vehicle', confidence: 0.9 };
  }
  if (/(rolex|omega|tudor|seiko|grand seiko|patek|audemars|cartier|breitling|manual wind|chronograph|caliber|box and papers|watch)/.test(t)) {
    return { categoryId: 'mechanical_watches', confidence: 0.85 };
  }
  if (/(rogue|concept2|peloton|bowflex|squat rack|power rack|barbell|dumbbell|kettlebell|treadmill|erg|gym)/.test(t)) {
    return { categoryId: 'gym_equipment', confidence: 0.85 };
  }
  if (/(macbook|iphone|ipad|sony|camera|lens|rtx|gpu|laptop|oled|electronics)/.test(t)) {
    return { categoryId: 'electronics', confidence: 0.8 };
  }
  return { categoryId: 'vehicle', confidence: 0.4 };
}

/* =====================================================================
   Labels & render helpers
   ===================================================================== */
const STATUS_LABEL = { new:'New', watch:'Watch', buy:'Buy', pass:'Pass', archived:'Archived' };
const STATUS_CLASS = { new:'blue', watch:'amber', buy:'green', pass:'neutral', archived:'neutral' };
const BENCHMARK_KIND_LABEL = { market_retail:'Market retail', trade_in:'Trade-in', comparable_sale:'Comparable sale', asking_average:'Asking average' };

function pageHead(title, sub){ return '<div class="page-head"><h1 class="page-title">'+esc(title)+'</h1><p class="page-sub">'+esc(sub)+'</p></div>'; }
function fmtNum(n){ return Number(n || 0).toLocaleString('en-US'); }
function fmtMiles(n){ return isMissing(n) ? '—' : fmtNum(n) + ' mi'; }
function regionOf(opp){
  const cs = [opp.listing.locationCity, opp.listing.locationState].filter(Boolean).join(', ');
  const r = opp.listing.locationRegion || '';
  if (cs && r && r.toLowerCase() === cs.toLowerCase()) return cs;
  return cs || r;
}
function statusBadge(s){ return '<span class="badge '+STATUS_CLASS[s]+'">'+STATUS_LABEL[s]+'</span>'; }
function srcTag(b){
  if (b.suppliedBy === 'sample') return '<span class="src-tag sample">⚠ Sample — not verified</span>';
  if (b.verified) return '<span class="src-tag" style="color:var(--success)">✓ Verified retrieval</span>';
  return '<span class="src-tag">User-supplied · not verified</span>';
}
function fmtField(v, key){
  if (isMissing(v)) return '—';
  if (key === 'listingPrice') return money(v);
  if (key === 'mileage') return fmtNum(v);
  return esc(v);
}
function numField(id, label, value, opts){
  opts = opts || {};
  const scale = opts.pctScale || 1;
  const shown = (value === '' || value == null) ? '' : round2(toNum(value) * scale);
  const dollar = !!opts.dollar;
  const suffix = (opts.pctScale || opts.pctSuffix) ? '%' : '';
  return '<div class="field"><label>'+esc(label)+'</label><div class="input-group">' +
    (dollar ? '<span class="prefix">$</span>' : '') +
    '<input id="'+id+'" class="input" type="text" inputmode="decimal" value="'+shown+'"'+(opts.skipCf?'':' data-cf="1"')+' style="'+(suffix ? 'padding-right:28px' : '')+'">' +
    (suffix ? '<span class="prefix" style="left:auto;right:12px">%</span>' : '') +
    '</div></div>';
}
function openSheet(html){
  $('#overlayRoot').innerHTML = '<div class="sheet-backdrop"></div><div class="sheet">'+html+'</div>';
  $('#overlayRoot .sheet-backdrop').addEventListener('click', () => { $('#overlayRoot').innerHTML = ''; });
}

/* =====================================================================
   Render dispatcher
   ===================================================================== */
let scanMode = 'paste';
let pendingExtract = null;
let arbModel = null;
let compareMode = false;

function render(){
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === state.activeTab));
  if (state.activeTab === 'scanner') renderScanner();
  else if (state.activeTab === 'autopsy') renderAutopsy();
  else if (state.activeTab === 'arbitrage') renderArbitrage();
  else if (state.activeTab === 'intel') renderIntel();
  else renderTracker();
}

/* =====================================================================
   Opportunity Scanner
   ===================================================================== */
function renderScanner(){
  $('#screen').innerHTML = '<div class="screen-pad">' +
    pageHead('Opportunity Scanner', 'Add a listing by hand, or paste a link / ad text.') +
    '<div class="segmented">' +
      '<button data-scanmode="paste" class="'+(scanMode==='paste'?'active':'')+'">Paste listing</button>' +
      '<button data-scanmode="manual" class="'+(scanMode==='manual'?'active':'')+'">Add manually</button>' +
    '</div>' +
    '<div class="mt12">' + (scanMode === 'paste' ? pasteModeHTML() : manualModeHTML()) + '</div>' +
  '</div>';
  bindScanner();
}
function pasteModeHTML(){
  return '<div class="card">' +
    '<div class="field"><label>Listing text or URL</label>' +
    '<textarea id="pasteInput" placeholder="Paste an ad or a listing link. Example: 2018 Toyota Camry SE, 48,500 miles, $17,900, Portland OR, clean title…"></textarea></div>' +
    '<button class="btn btn-primary" data-action="extract">Extract listing</button>' +
    '<p class="tiny muted mt8">Extraction runs on this device — nothing is sent anywhere, and it never fills in a market price.</p>' +
    '</div>' + (pendingExtract ? extractPreviewHTML() : '');
}
function extractPreviewHTML(){
  const keys = Object.keys(pendingExtract.fields);
  return '<div class="extract-card mt12">' +
    '<div class="section-title" style="margin-top:0">Extracted fields</div>' +
    (keys.length ? keys.map(k => {
      const f = pendingExtract.fields[k];
      const cls = f.confidence >= 0.85 ? 'green' : f.confidence >= 0.6 ? 'amber' : 'red';
      return '<div class="extract-row"><span class="ek">'+fieldLabel(k,'vehicle')+'</span><span class="ev">'+esc(f.value)+' <span class="badge '+cls+'" style="margin-left:6px">'+Math.round(f.confidence*100)+'%</span></span></div>';
    }).join('') : '<p class="muted small">No fields recognised. Try including a year, price and mileage.</p>') +
    '<p class="tiny muted mt8">'+esc(pendingExtract.note)+'</p>' +
    '<div class="btn-row mt12"><button class="btn btn-secondary" data-action="discard-extract">Discard</button><button class="btn btn-primary" data-action="save-extract">Save listing</button></div>' +
    '</div>';
}
function manualModeHTML(){
  const gridKeys = ['year','make','model','mileage','listingPrice','titleStatus','condition','sellerType','transmission','fuelType','drivetrain','bodyType','trim','vin','locationCity','locationState','locationZip','locationRegion'];
  return '<div class="card"><div class="grid2">' +
    gridKeys.map(k => fieldInput(k,'vehicle')).join('') +
    '</div>' + fieldInput('listingUrl','vehicle') +
    '<button class="btn btn-primary mt8" data-action="save-manual">Save listing</button>' +
    '<p class="tiny muted mt8">Required fields are marked with <span class="req">•</span>.</p></div>';
}
function fieldInput(key, catId){
  const f = fieldDef(key, catId);
  const req = f.required ? ' <span class="req">•</span>' : '';
  const id = 'f_' + key;
  let input;
  if (f.type === 'select'){
    input = '<select id="'+id+'"><option value="">—</option>' + (f.options||[]).map(o => '<option value="'+esc(o)+'">'+esc(o)+'</option>').join('') + '</select>';
  } else if (f.type === 'currency'){
    input = '<div class="input-group"><span class="prefix">$</span><input id="'+id+'" class="input" type="text" inputmode="decimal" placeholder="0"></div>';
  } else if (f.type === 'number'){
    input = '<input id="'+id+'" class="input" type="text" inputmode="numeric" placeholder="0">';
  } else if (f.type === 'date'){
    input = '<input id="'+id+'" class="input" type="date">';
  } else if (f.type === 'url'){
    input = '<input id="'+id+'" class="input" type="url" placeholder="https://">';
  } else {
    input = '<input id="'+id+'" class="input" type="text" placeholder="'+(f.help||'')+'">';
  }
  return '<div class="field"><label for="'+id+'">'+esc(f.label)+req+'</label>'+input+'</div>';
}
function bindScanner(){
  $$('#screen [data-scanmode]').forEach(b => b.onclick = () => { scanMode = b.dataset.scanmode; renderScanner(); });
  $$('#screen [data-action="extract"]').forEach(b => b.onclick = doExtract);
  $$('#screen [data-action="discard-extract"]').forEach(b => b.onclick = () => { pendingExtract = null; renderScanner(); });
  $$('#screen [data-action="save-extract"]').forEach(b => b.onclick = saveFromExtract);
  $$('#screen [data-action="save-manual"]').forEach(b => b.onclick = saveManual);
}
async function doExtract(){
  const ta = $('#pasteInput'); const val = ta ? ta.value.trim() : '';
  if (!val){ toast('Paste some text or a listing URL first'); return; }
  const btn = $('#screen [data-action="extract"]');
  if (btn){ btn.disabled = true; btn.textContent = 'Extracting…'; }
  let combined = val;
  let sourceUrl = null;
  const urlOnly = val.match(/^https?:\/\/[^\s]+$/i);
  if (urlOnly){
    sourceUrl = urlOnly[0];
    const tryFetch = async (proxyUrl) => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 20000);
      try {
        const r = await fetch(proxyUrl, { signal: ctl.signal, cache: 'no-store' });
        if (r.ok) {
          const txt = await r.text();
          if (txt && txt.length > 80) return txt;
        }
      } catch {} finally { clearTimeout(timer); }
      return null;
    };
    const fetched = (await tryFetch('https://r.jina.ai/' + sourceUrl)) ||
                    (await tryFetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(sourceUrl)));
    if (fetched) combined = sourceUrl + '\n' + fetched.slice(0, 15000);
  }
  pendingExtract = LocalExtractor.extract(combined, sourceUrl);
  pendingExtract.rawText = val;
  if (urlOnly && (combined === val || /just a moment|performing security verification|cf-browser-verification/i.test(combined))){
    pendingExtract.note = 'Site returned a bot/CAPTCHA check (e.g. Carvana Cloudflare). Paste the listing text directly if price/mileage are missing.';
  }
  renderScanner();
}
function saveFromExtract(){
  if (!pendingExtract) return;
  const listing = {};
  Object.keys(pendingExtract.fields).forEach(k => { listing[k] = pendingExtract.fields[k].value; });
  const isUrl = /^https?:\/\//i.test(pendingExtract.rawText || '');
  const ci = defaultCostInputs();
  if (listing.locationState && STATE_TAX_RATES[listing.locationState] !== undefined) {
    ci.taxRate = STATE_TAX_RATES[listing.locationState];
  }
  if (listing.sellerType === 'Dealer') {
    ci.documentationFee = 299;
    ci.registrationFee = 150;
  }
  if (pendingExtract.shippingCost > 0) ci.transportation = pendingExtract.shippingCost;
  const opp = { categoryId: pendingExtract.categoryId, title: pendingExtract.title,
    source: { type:'paste', pastedText: pendingExtract.rawText, url: isUrl ? pendingExtract.rawText : null },
    listing, costInputs: ci, notes:'', status:'new' };
  addOpportunity(opp);
  state.selectedOppId = opp.id; pendingExtract = null; saveState();
  toast('Listing saved — open in Autopsy');
  state.activeTab = 'autopsy'; render();
}
function saveManual(){
  const catId = 'vehicle', listing = {};
  let missing = false;
  cat(catId).fields.forEach(f => {
    const el = $('#f_' + f.key); const val = el ? el.value.trim() : '';
    if (f.type === 'currency' || f.type === 'number') listing[f.key] = val === '' ? '' : toNum(val);
    else listing[f.key] = val;
    if (f.required && val === '') missing = true;
  });
  if (missing){ toast('Fill in the required fields (marked •)'); return; }
  const title = [listing.year, listing.make, listing.model].filter(Boolean).join(' ');
  const opp = { categoryId: catId, title: title || 'Untitled listing', source:{ type:'manual' }, listing, notes:'', status:'new' };
  addOpportunity(opp);
  state.selectedOppId = opp.id; saveState();
  toast('Listing saved');
  state.activeTab = 'autopsy'; render();
}

/* =====================================================================
   Deal Autopsy
   ===================================================================== */
function renderAutopsy(){
  const opps = state.opportunities;
  if (!opps.length){
    $('#screen').innerHTML = '<div class="screen-pad">' + pageHead('Deal Autopsy','Transparent cost & margin on one listing.') +
      '<div class="empty"><div class="empty-emoji">🔬</div>No listings yet.<br><button class="btn btn-primary mt16" style="max-width:240px" data-action="goto-scanner">Add a listing</button></div></div>';
    $$('#screen [data-action="goto-scanner"]').forEach(b => b.onclick = () => { state.activeTab = 'scanner'; render(); });
    return;
  }
  if (!state.selectedOppId || !oppById(state.selectedOppId)) state.selectedOppId = opps[0].id;
  const opp = oppById(state.selectedOppId);
  const ci = costInputsFor(opp);
  const bm = benchmarkFor(opp);
  const an = AnalysisEngine.analyze(opp, bm);

  $('#screen').innerHTML = '<div class="screen-pad">' +
    pageHead('Deal Autopsy', 'Every number is yours; every step is explained.') +
    oppPickerHTML(opps) + factsHTML(opp) + costFormHTML(opp, ci) + benchmarkHTML(opp, bm) + resultHTML(an, opp) +
  '</div>';
  bindAutopsy(opp);
}
function oppPickerHTML(opps){
  return '<div class="card flat" style="padding:12px 16px"><div class="field" style="margin:0"><label>Listing</label>' +
    '<select id="oppPicker">' + opps.map(o => '<option value="'+o.id+'" '+(o.id===state.selectedOppId?'selected':'')+'>'+esc(o.title)+' — '+money(toNum(o.listing.listingPrice))+'</option>').join('') + '</select></div></div>';
}
function factsHTML(opp){
  return '<div class="card">' +
    '<div class="kv"><span class="k">'+esc(opp.title)+'</span><span class="v">'+money(toNum(opp.listing.listingPrice))+'</span></div>' +
    '<div class="kv"><span class="k">Mileage</span><span class="v">'+fmtMiles(opp.listing.mileage)+'</span></div>' +
    '<div class="kv"><span class="k">Condition</span><span class="v">'+esc(opp.listing.condition||'—')+'</span></div>' +
    '<div class="kv"><span class="k">Title</span><span class="v">'+esc(opp.listing.titleStatus||'—')+'</span></div>' +
    '<div class="kv"><span class="k">Location</span><span class="v">'+esc(regionOf(opp)||'—')+'</span></div>' +
    '<div class="kv"><span class="k">Seller</span><span class="v">'+esc(opp.listing.sellerType||'—')+'</span></div>' +
  '</div>';
}
function costFormHTML(opp, ci){
  const f = ci.financing || { used:false, downPayment:0, apr:6.5, termMonths:60 };
  return '<div class="card">' +
    '<div class="section-title" style="margin-top:0">Acquisition cost</div>' +
    '<div class="grid2">' +
      numField('ci_taxRate','Tax rate', ci.taxRate, { pctScale:100 }) +
      numField('ci_registrationFee','Registration', ci.registrationFee, { dollar:true }) +
      numField('ci_documentationFee','Doc fee', ci.documentationFee, { dollar:true }) +
      numField('ci_transportation','Transport', ci.transportation, { dollar:true }) +
      numField('ci_inspection','Inspection', ci.inspection, { dollar:true }) +
      numField('ci_repairs','Repairs', ci.repairs, { dollar:true }) +
    '</div>' +
    '<div class="toggle-row mt12"><div class="toggle-text"><div class="toggle-title">Financing</div><div class="toggle-desc">Count interest as an acquisition cost</div></div>' +
      '<label class="switch"><input type="checkbox" data-action="fin-toggle" '+(f.used?'checked':'')+'><span class="track"></span><span class="thumb"></span></label></div>' +
    (f.used ? '<div class="grid2 mt8">' +
      numField('ci_finDown','Down payment', f.downPayment, { dollar:true }) +
      numField('ci_finApr','APR', f.apr, { pctSuffix:true }) +
      numField('ci_finTerm','Term (months)', f.termMonths) +
    '</div>' : '') +
  '</div>';
}
function benchmarkHTML(opp, bm){
  return '<div class="card">' +
    '<div class="section-title" style="margin-top:0">Market benchmark <span class="tiny muted">(independently supplied)</span></div>' +
    (bm ? '<div class="kv"><span class="k">Current</span><span class="v">'+money(bm.value)+'</span></div>' +
          '<div class="kv"><span class="k">Source</span><span class="v">'+esc(bm.source)+'</span></div>' +
          '<div class="gap8 wrap mt8">'+srcTag(bm)+'<span class="badge neutral">'+BENCHMARK_KIND_LABEL[bm.kind]+'</span></div>'
        : '<p class="muted small">No benchmark yet. Add one below — the app never invents a market price.</p>') +
    '<div class="divider"></div>' +
    '<div class="grid2">' +
      '<div class="field"><label>Type</label><select id="bm_kind">' + Object.keys(BENCHMARK_KIND_LABEL).map(k => '<option value="'+k+'" '+(bm&&bm.kind===k?'selected':'')+'>'+BENCHMARK_KIND_LABEL[k]+'</option>').join('') + '</select></div>' +
      numField('bm_value','Value', bm ? bm.value : '', { dollar:true, skipCf:true }) +
    '</div>' +
    '<div class="field"><label>Where did this number come from?</label><input id="bm_source" class="input" type="text" value="'+esc(bm?bm.source:'')+'" placeholder="e.g. My research / a listing I found"></div>' +
    '<div class="field"><label>Note (optional)</label><input id="bm_note" class="input" type="text" value="'+esc(bm?bm.note:'')+'" placeholder="Any context"></div>' +
    '<div class="btn-row"><button class="btn btn-secondary" data-action="remove-benchmark" '+(bm?'':'disabled')+'>Remove</button>' +
    (opp.categoryId==='vehicle' && opp.listing.make ? '<button class="btn btn-secondary" data-action="fetch-comps">Fetch Live Comps</button>' : '') +
    '<button class="btn btn-primary" data-action="save-benchmark">'+(bm?'Update benchmark':'Save benchmark')+'</button></div>' +
  '</div>';
}
function resultHTML(an, opp){
  const v = VERDICT[an.verdict];
  return '<div class="card">' +
    '<div class="section-title" style="margin-top:0">Verdict</div>' +
    '<div class="verdict '+v.cls+'"><div class="vh"><span>'+v.mark+'</span> '+v.label+'</div>' +
      '<div class="vs">' + (an.delta != null ? 'Margin ' + money(an.delta) + ' (' + pct(an.deltaPct) + ' of total cost)' : 'Add a benchmark to see the margin') + '</div></div>' +
    '<div class="divider"></div>' +
    '<div class="kv"><span class="k">Total acquisition cost</span><span class="v">'+money(an.cost.totalAcquisitionCost)+'</span></div>' +
    '<div class="kv"><span class="k">Benchmark</span><span class="v">'+(an.benchmark ? money(an.benchmark.value) : '—')+'</span></div>' +
    '<div class="kv"><span class="k">Margin (benchmark − cost)</span><span class="v '+(an.delta == null ? '' : an.delta >= 0 ? 'pos' : 'neg')+'">'+(an.delta == null ? '—' : money(an.delta))+'</span></div>' +
    '<div class="divider"></div>' +
    '<div class="section-title" style="margin-top:0">Confidence</div>' +
    '<div class="gap8"><span class="badge '+(an.confidence==='high'?'green':an.confidence==='medium'?'amber':'red')+'">'+an.confidence+'</span><span class="small muted">'+an.confidenceScore+'/100</span></div>' +
    '<div class="conf-bar"><div class="conf-fill '+an.confidence+'" style="width:'+an.confidenceScore+'%"></div></div>' +
    '<ul class="assumption-list mt8">' + an.confidenceReasons.map(r => '<li><span>·</span>'+esc(r)+'</li>').join('') + '</ul>' +
    (an.missingData.length ? '<div class="section-title">Missing data</div><ul class="missing-list">'+an.missingData.map(m => '<li><span>!</span>'+esc(m.label)+(m.help?' — '+esc(m.help):'')+'</li>').join('')+'</ul>' : '') +
    '<div class="section-title">Assumptions</div><ul class="assumption-list">'+an.assumptions.map(a => '<li><span>·</span>'+esc(a)+'</li>').join('')+'</ul>' +
    '<div class="section-title">How every number is calculated</div><ul class="explain">'+an.explanations.map(e => '<li><span class="ex-label">'+esc(e.label)+'</span><span class="ex-detail">'+esc(e.detail)+'</span></li>').join('')+'</ul>' +
    '<div class="section-title">Status</div><div class="chips">'+Object.keys(STATUS_LABEL).filter(s => s !== 'archived').map(s => '<button class="chip '+(opp.status===s?'active':'')+'" data-action="set-status" data-status="'+s+'">'+STATUS_LABEL[s]+'</button>').join('')+'</div>' +
  '</div>';
}
function bindAutopsy(opp){
  const picker = $('#oppPicker');
  if (picker) picker.onchange = () => { state.selectedOppId = picker.value; saveState(); renderAutopsy(); };
  const readCost = () => {
    const ci = opp.costInputs || defaultCostInputs();
    const g = id => { const el = $('#'+id); return el ? el.value : ''; };
    ci.taxRate = toNum(g('ci_taxRate')) / 100;
    ci.registrationFee = toNum(g('ci_registrationFee'));
    ci.documentationFee = toNum(g('ci_documentationFee'));
    ci.transportation = toNum(g('ci_transportation'));
    ci.inspection = toNum(g('ci_inspection'));
    ci.repairs = toNum(g('ci_repairs'));
    ci.financing = ci.financing || { used:false, downPayment:0, apr:6.5, termMonths:60 };
    ci.financing.downPayment = toNum(g('ci_finDown'));
    ci.financing.apr = toNum(g('ci_finApr'));
    ci.financing.termMonths = toNum(g('ci_finTerm'));
    opp.costInputs = ci; saveState(); renderAutopsy();
  };
  $$('#screen [data-cf]').forEach(el => el.onchange = readCost);
  $$('#screen [data-action="fin-toggle"]').forEach(el => el.onchange = () => {
    const ci = opp.costInputs || defaultCostInputs(); ci.financing = ci.financing || { used:false, downPayment:0, apr:6.5, termMonths:60 };
    ci.financing.used = el.checked; opp.costInputs = ci; saveState(); renderAutopsy();
  });
  $$('#screen [data-action="save-benchmark"]').forEach(b => b.onclick = () => {
    const kind = $('#bm_kind').value, value = $('#bm_value').value, source = $('#bm_source').value.trim(), note = $('#bm_note').value.trim();
    if (!value || !source){ toast('Enter a benchmark value and where it came from'); return; }
    saveBenchmark(opp.id, kind, value, source, note);
    toast('Benchmark saved'); renderAutopsy();
  });
  $$('#screen [data-action="fetch-comps"]').forEach(b => b.onclick = async () => {
    b.disabled = true; b.textContent = 'Fetching…';
    try {
      const slug = [opp.listing.make, opp.listing.model].filter(Boolean).map(s => String(s).toLowerCase().replace(/\s+/g, '-')).join('/');
      const url = 'https://r.jina.ai/https://www.carmax.com/cars/' + slug;
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 25000);
      const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const txt = await r.text();
      const prices = [...txt.matchAll(/\$\s?([1-9][0-9,]{3,6})(?!\s*(?:shipping|\/mo|per\s*mo|month))/gi)]
        .map(m => parseFloat(m[1].replace(/,/g, '')))
        .filter(n => n >= 2000 && n <= 200000);
      if (!prices.length) throw new Error('No comparable prices found');
      const avg = Math.round(prices.reduce((a, x) => a + x, 0) / prices.length);
      saveBenchmark(opp.id, 'asking_average', avg, 'CarMax live comps (' + prices.length + ' listings)', 'Fetched via CarMax search');
      toast('Loaded ' + prices.length + ' live comps (avg ' + money(avg) + ')');
      renderAutopsy();
    } catch (err) {
      toast('Comps unavailable: ' + (err.message || err));
      b.disabled = false; b.textContent = 'Fetch Live Comps';
    }
  });
  $$('#screen [data-action="remove-benchmark"]').forEach(b => b.onclick = () => { removeBenchmark(opp.id); toast('Benchmark removed'); renderAutopsy(); });
  $$('#screen [data-action="set-status"]').forEach(b => b.onclick = () => { opp.status = b.dataset.status; saveState(); renderAutopsy(); });
}

/* =====================================================================
   Geographic Arbitrage
   ===================================================================== */
function renderArbitrage(){
  const models = SpreadEngine.models();
  if (!arbModel && models.length) arbModel = models[0].make + '|' + models[0].model;
  $('#screen').innerHTML = '<div class="screen-pad">' +
    pageHead('Geographic Arbitrage', 'Same model, different regions — where is it cheaper?') +
    (models.length ? arbModelsHTML(models) + arbResultHTML() : '<div class="empty"><div class="empty-emoji">🗺</div>Add listings with a make, model and region to compare.</div>') +
    '<p class="tiny muted mt12">Based on your stored listings — not a verified market claim.</p>' +
  '</div>';
  bindArbitrage();
}
function arbModelsHTML(models){
  return '<div class="chips">' + models.map(m => {
    const key = m.make + '|' + m.model;
    return '<button class="chip '+(arbModel===key?'active':'')+'" data-model="'+esc(key)+'">'+esc(m.make+' '+m.model)+'</button>';
  }).join('') + '</div>';
}
function arbResultHTML(){
  if (!arbModel) return '';
  const parts = arbModel.split('|');
  const sp = SpreadEngine.forModel(parts[0], parts[1]);
  const rows = sp.regions.map(r => '<tr '+(r.region===sp.bestRegion?'class="hl"':'')+'><td>'+esc(r.region)+(r.region===sp.bestRegion?' <span class="badge green">best</span>':'')+'</td><td class="r">'+r.listingCount+'</td><td class="r">'+money(r.minPrice)+'</td><td class="r">'+money(r.avgPrice)+'</td><td class="r">'+money(r.maxPrice)+'</td></tr>').join('');
  return '<div class="card mt12"><table class="tbl"><thead><tr><th>Region</th><th class="r">Listings</th><th class="r">Min</th><th class="r">Avg</th><th class="r">Max</th></tr></thead><tbody>'+rows+'</tbody></table></div>' +
    (sp.spread > 0 ? '<div class="card"><div class="kv"><span class="k">Price spread</span><span class="v pos">'+money(sp.spread)+'</span></div><div class="kv"><span class="k">Cheapest region (avg)</span><span class="v">'+esc(sp.bestRegion)+'</span></div><p class="small muted mt8">The spread is the gap between the lowest and highest region averages. Check whether shipping still keeps the cheaper region ahead.</p></div>' : '');
}
function bindArbitrage(){
  $$('#screen [data-model]').forEach(b => b.onclick = () => { arbModel = b.dataset.model; renderArbitrage(); });
}

/* =====================================================================
   Market Intelligence
   ===================================================================== */
function renderIntel(){
  const bs = state.benchmarks.slice();
  const stats = benchmarkStats(bs);
  $('#screen').innerHTML = '<div class="screen-pad">' +
    pageHead('Market Intelligence', 'Your supplied market data — nothing invented.') +
    (bs.length ? statsHTML(stats) + benchListHTML(bs) : '<div class="empty"><div class="empty-emoji">📊</div>No market data yet.<br>Add a benchmark in Deal Autopsy.</div>') +
    '<p class="tiny muted mt12">Every number below shows its source. The app does not fetch or guess market prices.</p>' +
  '</div>';
}
function benchmarkStats(bs){
  if (!bs.length) return null;
  const vals = bs.map(b => b.value).sort((a,b) => a - b);
  const mid = Math.floor(vals.length / 2);
  const median = vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
  return { count: bs.length, min: vals[0], median: round2(median), max: vals[vals.length - 1] };
}
function statsHTML(s){
  return '<div class="card"><div class="section-title" style="margin-top:0">Your data points</div>' +
    '<div class="grid2">' +
      '<div class="kv"><span class="k">Count</span><span class="v">'+s.count+'</span></div>' +
      '<div class="kv"><span class="k">Min</span><span class="v">'+money(s.min)+'</span></div>' +
      '<div class="kv"><span class="k">Median</span><span class="v">'+money(s.median)+'</span></div>' +
      '<div class="kv"><span class="k">Max</span><span class="v">'+money(s.max)+'</span></div>' +
    '</div><p class="small muted mt8">Based on '+s.count+' point'+(s.count===1?'':'s')+' you supplied — not a market claim.</p></div>';
}
function benchListHTML(bs){
  return bs.map(b => {
    const opp = oppById(b.opportunityId);
    return '<div class="card flat"><div class="kv"><span class="k">'+(opp?esc(opp.title):'—')+'</span><span class="v">'+money(b.value)+'</span></div>' +
      '<div class="kv"><span class="k">Type</span><span class="v">'+BENCHMARK_KIND_LABEL[b.kind]+'</span></div>' +
      '<div class="kv"><span class="k">Source</span><span class="v">'+esc(b.source)+'</span></div>' +
      '<div class="gap8 wrap mt8">'+srcTag(b)+'<span class="tiny muted">'+esc(b.retrievedAt?new Date(b.retrievedAt).toLocaleString():'')+'</span></div>' +
    '</div>';
  }).join('');
}

/* =====================================================================
   Opportunity Tracker
   ===================================================================== */
function renderTracker(){
  const filter = state.trackerFilter || 'all';
  const list = state.opportunities.filter(o => filter === 'all' || o.status === filter);
  $('#screen').innerHTML = '<div class="screen-pad">' +
    pageHead('Opportunity Tracker', 'Your saved listings and their status.') +
    '<div class="chips mb8">' + ['all','new','watch','buy','pass'].map(f => '<button class="chip '+(filter===f?'active':'')+'" data-filter="'+f+'">'+(f==='all'?'All':STATUS_LABEL[f])+'</button>').join('') + '</div>' +
    '<div class="gap8 mb8"><button class="btn btn-secondary btn-sm" data-action="toggle-compare">'+(compareMode?'Done':'Compare')+'</button>' +
    (compareMode && state.compareIds.length >= 2 ? '<button class="btn btn-primary btn-sm" data-action="show-compare">Compare '+state.compareIds.length+'</button>' : '') +
    '<button class="btn btn-secondary btn-sm" data-action="export-json">Export JSON</button>' +
    '<label class="btn btn-secondary btn-sm" style="cursor:pointer">Import JSON<input type="file" accept=".json,application/json" data-action="import-json" style="display:none"></label>' +
    (state.opportunities.length ? '<button class="btn btn-secondary btn-sm" style="color:var(--danger)" data-action="clear-all">Clear All</button>' : '') +
    '</div>' +
    (list.length ? list.map(trackerCardHTML).join('') : '<div class="empty"><div class="empty-emoji">🗂</div>No listings here.</div>') +
  '</div>';
  bindTracker();
}
function trackerCardHTML(o){
  const an = AnalysisEngine.analyze(o, benchmarkFor(o));
  const v = VERDICT[an.verdict];
  return '<div class="card">' +
    '<div class="card-row">' +
    (compareMode ? '<input type="checkbox" data-action="cmp-check" data-id="'+o.id+'" '+(state.compareIds.indexOf(o.id)>=0?'checked':'')+' style="width:22px;height:22px;flex:0 0 auto">' : '') +
    '<div style="flex:1"><div style="font-weight:700">'+esc(o.title)+'</div>' +
      '<div class="small muted">'+esc(regionOf(o)||'—')+' · '+fmtMiles(o.listing.mileage)+' · '+esc(o.listing.condition||'—')+'</div>' +
      '<div class="badge-row">'+statusBadge(o.status)+(benchmarkFor(o)?'<span class="badge '+(an.delta==null?'neutral':an.delta>=0?'green':v.cls==='thin'?'amber':'red')+'">'+v.mark+' '+(an.delta!=null?money(an.delta):'—')+'</span>':'')+'</div>' +
    '</div>' +
    '<div style="text-align:right;flex:0 0 auto"><div class="money" style="font-weight:700">'+money(toNum(o.listing.listingPrice))+'</div><div style="display:flex;gap:6px;justify-content:flex-end;margin-top:8px;"><button class="btn btn-secondary btn-sm" data-action="open-opp" data-id="'+o.id+'">Autopsy</button><button class="btn btn-secondary btn-sm" style="color:var(--danger)" data-action="delete-opp" data-id="'+o.id+'">Delete</button></div></div>' +
    '</div></div>';
}
function bindTracker(){
  $$('#screen [data-filter]').forEach(b => b.onclick = () => { state.trackerFilter = b.dataset.filter; saveState(); renderTracker(); });
  $$('#screen [data-action="toggle-compare"]').forEach(b => b.onclick = () => { compareMode = !compareMode; if (!compareMode) state.compareIds = []; saveState(); renderTracker(); });
  $$('#screen [data-action="cmp-check"]').forEach(b => b.onchange = () => {
    const id = b.dataset.id;
    const i = state.compareIds.indexOf(id);
    if (b.checked && i < 0) state.compareIds.push(id);
    else if (!b.checked && i >= 0) state.compareIds.splice(i, 1);
    saveState(); renderTracker();
  });
  $$('#screen [data-action="show-compare"]').forEach(b => b.onclick = openCompareSheet);
  $$('#screen [data-action="open-opp"]').forEach(b => b.onclick = () => { state.selectedOppId = b.dataset.id; saveState(); state.activeTab = 'autopsy'; render(); });
  $$('#screen [data-action="delete-opp"]').forEach(b => b.onclick = () => {
    deleteOpportunity(b.dataset.id);
    toast('Listing deleted');
    renderTracker();
  });
  $$('#screen [data-action="clear-all"]').forEach(b => b.onclick = () => {
    if (!confirm('Delete all listings and benchmarks for user "' + activeProfile + '"?')) return;
    state.opportunities = [];
    state.benchmarks = [];
    state.compareIds = [];
    state.selectedOppId = null;
    saveState();
    toast('All entries cleared');
    renderTracker();
  });
  $$('#screen [data-action="export-json"]').forEach(b => b.onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'opportunity-engine-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  $$('#screen [data-action="import-json"]').forEach(inp => inp.onchange = async () => {
    const file = inp.files && inp.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || !Array.isArray(parsed.opportunities)) throw new Error('Invalid backup format');
      state = parsed;
      saveState();
      render();
    } catch (e) {
      alert('Import failed: ' + (e.message || e));
    }
  });
}
function openCompareSheet(){
  const opps = state.compareIds.map(oppById).filter(Boolean);
  if (opps.length < 2) return;
  const fields = ['year','make','model','mileage','titleStatus','condition','sellerType','locationRegion','listingPrice'];
  let rows = '';
  fields.forEach(k => { rows += '<tr><td style="color:var(--text-secondary)">'+fieldLabel(k,'vehicle')+'</td>' + opps.map(o => '<td>'+fmtField(o.listing[k], k)+'</td>').join('') + '</tr>'; });
  rows += '<tr><td style="color:var(--text-secondary)">Total cost</td>' + opps.map(o => '<td>'+money(AnalysisEngine.analyze(o, benchmarkFor(o)).cost.totalAcquisitionCost)+'</td>').join('') + '</tr>';
  rows += '<tr><td style="color:var(--text-secondary)">Benchmark</td>' + opps.map(o => { const b = benchmarkFor(o); return '<td>'+(b?money(b.value):'—')+'</td>'; }).join('') + '</tr>';
  rows += '<tr><td style="color:var(--text-secondary)">Margin</td>' + opps.map(o => { const an = AnalysisEngine.analyze(o, benchmarkFor(o)); return '<td class="'+(an.delta==null?'':an.delta>=0?'pos':'neg')+'">'+(an.delta==null?'—':money(an.delta))+'</td>'; }).join('') + '</tr>';
  openSheet('<div class="sheet-grip"></div><div class="sheet-title">Compare '+opps.length+' listings</div><div class="sheet-sub">Acquisition cost vs benchmark, side by side.</div><div class="cmp-wrap"><table class="tbl cmp-table"><thead><tr><th></th>'+opps.map(o=>'<th>'+esc(o.title)+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>');
}

/* =====================================================================
   Bootstrap
   ===================================================================== */
function renderProfileBar(){
  const sel = $('#profilePicker');
  if (!sel) return;
  const profiles = getProfiles();
  if (!profiles.includes(activeProfile)) profiles.push(activeProfile);
  sel.innerHTML = profiles.map(p => '<option value="'+esc(p)+'" '+(p===activeProfile?'selected':'')+'>'+esc(p)+'</option>').join('');
}
function bindGlobal(){
  $$('.tab').forEach(t => t.onclick = () => { state.activeTab = t.dataset.tab; saveState(); render(); });
  renderProfileBar();
  const sel = $('#profilePicker');
  if (sel) sel.onchange = () => { switchProfile(sel.value); renderProfileBar(); render(); toast('Switched to user: ' + activeProfile); };
  const addBtn = $('#addProfileBtn');
  if (addBtn) addBtn.onclick = () => {
    const name = prompt('New user profile name (e.g. alex, work):');
    if (!name || !name.trim()) return;
    switchProfile(name);
    renderProfileBar();
    render();
    toast('Active user: ' + activeProfile);
  };
}
function init(){
  seedIfNeeded();
  bindGlobal();
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  render();
}
if (typeof document !== 'undefined') init();
