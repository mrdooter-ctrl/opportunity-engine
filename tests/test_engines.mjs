import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const appPath = path.resolve(import.meta.dirname, '..', 'app.js');
const code = fs.readFileSync(appPath, 'utf8');

const storage = new Map();
const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Number,
  String,
  Array,
  Object,
  RegExp,
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  },
};
vm.createContext(sandbox);
vm.runInContext(
  code + '\nthis.__exports = { CATEGORIES, CostEngine, AnalysisEngine, SpreadEngine, LocalExtractor, state, seedIfNeeded, addOpportunity, deleteOpportunity, switchProfile, getProfiles };',
  sandbox
);
const { CATEGORIES, CostEngine, AnalysisEngine, LocalExtractor, state, seedIfNeeded, addOpportunity, deleteOpportunity, switchProfile, getProfiles } = sandbox.__exports;
seedIfNeeded();

// 0. CarMax URL + text extraction
const carmax = LocalExtractor.extract(
  'https://www.carmax.com/car/26123456\n2022 Honda Civic Sport $21,998 28k miles 19XFL2H8XNE012345 TX',
  'https://www.carmax.com/car/26123456'
);
assert.equal(carmax.fields.year.value, 2022);
assert.equal(carmax.fields.make.value, 'Honda');
assert.equal(carmax.fields.model.value, 'Civic');
assert.equal(carmax.fields.listingPrice.value, 21998);
assert.equal(carmax.fields.mileage.value, 28000);
assert.equal(carmax.fields.sellerType.value, 'Dealer');
assert.equal(carmax.fields.listingUrl.value, 'https://www.carmax.com/car/26123456');

const carmax70306819 = LocalExtractor.extract(
  'https://www.carmax.com/car/70306819\nTitle: Used 2016 BMW 320 in Ft. Lauderdale, FL | CarMax\n## 2016 BMW 320 I 95k miles\n$13,599\n$449 shipping\nShips from CarMax Ft. Lauderdale, FL',
  'https://www.carmax.com/car/70306819'
);
assert.equal(carmax70306819.fields.year.value, 2016);
assert.equal(carmax70306819.fields.make.value, 'BMW');
assert.equal(carmax70306819.fields.model.value, '320');
assert.equal(carmax70306819.fields.listingPrice.value, 13599);
assert.equal(carmax70306819.fields.mileage.value, 95000);
assert.equal(carmax70306819.fields.locationCity.value, 'Ft. Lauderdale');
assert.equal(carmax70306819.fields.locationState.value, 'FL');
assert.equal(carmax70306819.shippingCost, 449);

const carmaxCamera = LocalExtractor.extract(
  'https://www.carmax.com/car/70306819\n2016 BMW 320 I 95k miles Rear View Camera $13,599 $449 shipping Ships from CarMax Ft. Lauderdale, FL © 2026 CarMax',
  'https://www.carmax.com/car/70306819'
);
assert.equal(carmaxCamera.categoryId, 'vehicle');
assert.equal(carmaxCamera.fields.year.value, 2016);

const autoHonda = LocalExtractor.extract('2019 Honda CR-V EX Automatic Clean title Private party $22,499 Seattle WA');
assert.equal(autoHonda.categoryId, 'vehicle');
assert.equal(autoHonda.fields.titleStatus.value, 'Clean');
assert.equal(autoHonda.fields.sellerType.value, 'Private');
assert.equal(autoHonda.fields.locationCity.value, 'Seattle');
assert.equal(autoHonda.fields.locationState.value, 'WA');

const tesla3 = LocalExtractor.extract('2022 Tesla Model 3 Long Range $29,950 $428/mo Seattle WA');
assert.equal(tesla3.fields.model.value, 'Model 3');
assert.equal(tesla3.fields.listingPrice.value, 29950);

const carmax70134570 = LocalExtractor.extract(
  'https://www.carmax.com/car/70134570\nTitle: Used 2017 Ford Mustang in Manchester, NH | CarMax\n## 2017 Ford Mustang Ecoboost Premium 53k miles\n$21,998\n$1,199 shipping\nShips from CarMax Manchester, NH',
  'https://www.carmax.com/car/70134570'
);
assert.equal(carmax70134570.categoryId, 'vehicle');
assert.equal(carmax70134570.fields.year.value, 2017);
assert.equal(carmax70134570.fields.make.value, 'Ford');
assert.equal(carmax70134570.fields.model.value, 'Mustang');
assert.equal(carmax70134570.fields.listingPrice.value, 21998);
assert.equal(carmax70134570.fields.mileage.value, 53000);
assert.equal(carmax70134570.fields.locationCity.value, 'Manchester');
assert.equal(carmax70134570.fields.locationState.value, 'NH');
assert.equal(carmax70134570.shippingCost, 1199);

// 1. All 4 categories exist
assert.ok(CATEGORIES.vehicle, 'vehicle category present');
assert.ok(CATEGORIES.electronics, 'electronics category present');
assert.ok(CATEGORIES.gym_equipment, 'gym_equipment category present');
assert.ok(CATEGORIES.mechanical_watches, 'mechanical_watches category present');

// 1b. Test 20 diverse listings (vehicles, gym equipment, mechanical watches)
const sampleListings = [
  ['https://www.carmax.com/car/26123456 2022 Honda Civic $21,998 28k miles TX', 'vehicle', 21998],
  ['https://www.carvana.com/vehicle/3001 2021 Toyota Camry $23,490 31,200 miles FL', 'vehicle', 23490],
  ['https://www.autotrader.com/cars-for-sale/vehicledetails/1 2020 Ford F-150 $34,500 42,000 miles OH', 'vehicle', 34500],
  ['https://www.cars.com/vehicledetail/99 2023 Mazda CX-5 $27,800 12,500 miles NC', 'vehicle', 27800],
  ['https://www.cargurus.com/Cars/l-Used-Subaru-Outback 2019 Subaru Outback $19,950 54,000 miles CO', 'vehicle', 19950],
  ['2021 Tesla Model 3 Long Range $26,900 35,000 mi Clean title CA', 'vehicle', 26900],
  ['2018 BMW 330i xDrive $18,400 61,200 miles NY', 'vehicle', 18400],
  ['2022 Hyundai Tucson SEL $24,100 19,800 miles GA', 'vehicle', 24100],
  ['2020 Kia Telluride EX $29,500 48,000 miles VA', 'vehicle', 29500],
  ['2019 Jeep Wrangler Unlimited $28,900 44,500 miles AZ', 'vehicle', 28900],
  ['Rogue RML-390F Power Rack + Ohio Bar $950 PA', 'gym_equipment', 950],
  ['Concept2 Model D Rower PM5 $725 WA', 'gym_equipment', 725],
  ['Peloton Bike+ Plus Good condition $850 NJ', 'gym_equipment', 850],
  ['Bowflex SelectTech 552 Dumbbells pair $280 IL', 'gym_equipment', 280],
  ['Rogue Echo Bike v3 $600 TX', 'gym_equipment', 600],
  ['Rolex Submariner 124060 Automatic Box and Papers $11,500 NY', 'mechanical_watches', 11500],
  ['Omega Speedmaster Professional 310.30.42.50.01.001 Manual Wind $5,400 CA', 'mechanical_watches', 5400],
  ['Tudor Black Bay 58 79030N Automatic Full Set $2,950 FL', 'mechanical_watches', 2950],
  ['Grand Seiko SBGA211 Snowflake Automatic $4,300 MA', 'mechanical_watches', 4300],
  ['Seiko Prospex SPB143 Automatic Watch Only $780 OR', 'mechanical_watches', 780],
];
assert.equal(sampleListings.length, 20);
for (const [text, expectedCat, expectedPrice] of sampleListings) {
  const res = LocalExtractor.extract(text);
  assert.equal(res.categoryId, expectedCat, `category mismatch for: ${text}`);
  assert.equal(res.fields.listingPrice.value, expectedPrice, `price mismatch for: ${text}`);
}

// 2. CostEngine zero-APR division (r === 0)
const opp = {
  id: 't1',
  categoryId: 'vehicle',
  listing: { year: 2022, make: 'Honda', model: 'Civic', mileage: 25000, titleStatus: 'Clean', condition: 'Good', listingPrice: 20000 },
};
const costZeroApr = CostEngine.compute(opp, {
  taxRate: 0.06,
  registrationFee: 200,
  documentationFee: 100,
  transportation: 0,
  inspection: 150,
  repairs: 0,
  financing: { used: true, downPayment: 2000, apr: 0, termMonths: 36 },
});
assert.equal(costZeroApr.salesTax.amount, 1200);
assert.equal(costZeroApr.financing.monthlyPayment, 500);
assert.equal(costZeroApr.financing.totalInterest, 0);
assert.equal(costZeroApr.totalAcquisitionCost, 21650);

// 3. AnalysisEngine verdict boundaries & unverified confidence cap
const pos = AnalysisEngine.analyze(opp, { value: 25000, verified: false, source: 'manual' });
assert.equal(pos.verdict, 'positive_margin');
assert.notEqual(pos.confidence.level, 'high', 'unverified benchmark cannot be high confidence');

const thin = AnalysisEngine.analyze(opp, { value: 22000, verified: true, source: 'user' });
assert.equal(thin.verdict, 'thin_margin');

const neg = AnalysisEngine.analyze(opp, { value: 21000, verified: true, source: 'user' });
assert.equal(neg.verdict, 'negative_margin');

const nodata = AnalysisEngine.analyze(opp, null);
assert.equal(nodata.verdict, 'insufficient_data');

// 4. Delete entry & multi-user profile isolation
const added = addOpportunity({ title: 'Test Car', listing: { listingPrice: 10000 } });
assert.equal(sandbox.__exports.state.opportunities.length, 1);
deleteOpportunity(added.id);
assert.equal(sandbox.__exports.state.opportunities.length, 0);

switchProfile('alex');
addOpportunity({ title: 'Alex Car', listing: { listingPrice: 15000 } });
assert.ok(getProfiles().includes('alex'));
switchProfile('default');
// default profile remains empty while alex has Alex Car
assert.equal(storage.get('oe_v2:alex').includes('Alex Car'), true);
assert.equal(storage.get('oe_v2') ? storage.get('oe_v2').includes('Alex Car') : false, false);

console.log('ALL OPPORTUNITY ENGINE TESTS PASSED');
