import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_TEAR_CONFIG,
  MAX_CURSOR_TEARS,
  NIGHT_TEAR_CONFIG,
  TearFieldState,
  clientToAspectCoords,
  computeNightSweep,
  computeOpeningFactor,
  computeTearCurrentRadius,
} from './tearEngine';
import {
  TAB_AUTO_ADVANCE_MS,
  createTabController,
  getTabProgress,
  selectTabManually,
  setTabBarHovered,
  tickTabController,
  validateContactSalesForm,
  validateSignInForm,
} from './formsAndTabs';

test('clientToAspectCoords maps center to (0,0) and preserves height span of 1.0', () => {
  const center = clientToAspectCoords(720, 360, 1440, 720);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);

  const topRight = clientToAspectCoords(1440, 0, 1440, 720);
  assert.equal(topRight.x, 1.0); // aspect = 2 -> right edge = +1.0
  assert.equal(topRight.y, 0.5);

  const bottomLeft = clientToAspectCoords(0, 720, 1440, 720);
  assert.equal(bottomLeft.x, -1.0);
  assert.equal(bottomLeft.y, -0.5);
});

test('computeOpeningFactor waits 0.35s, eases out with slight overshoot, and settles at 1', () => {
  assert.equal(computeOpeningFactor(0), 0);
  assert.equal(computeOpeningFactor(0.35), 0);
  const mid = computeOpeningFactor(0.35 + 0.75);
  assert.ok(mid > 0.85, `Expected rapid quartic ease-out at midpoint, got ${mid}`);
  const settled = computeOpeningFactor(0.35 + 1.5);
  assert.equal(settled, 1.0);
  assert.equal(computeOpeningFactor(0, 0.35, 1.5, true), 1.0);
});

test('computeNightSweep transitions cleanly from 0 to 1', () => {
  assert.equal(computeNightSweep(0), 0);
  assert.ok(computeNightSweep(0.8) > 0.5);
  assert.equal(computeNightSweep(3.0), 1.0);
  assert.equal(computeNightSweep(0, 0.2, 1.35, true), 1.0);
});

test('computeTearCurrentRadius grows over first 7% and decays smoothly to 0', () => {
  const tear = { x: 0, y: 0, bornAt: 10, radius: 0.1, duration: 2.8 };
  assert.equal(computeTearCurrentRadius(tear, 9.9), 0);
  const growing = computeTearCurrentRadius(tear, 10 + 2.8 * 0.035);
  assert.ok(growing > 0.03 && growing < 0.08, `Expected mid-grow radius, got ${growing}`);
  const peak = computeTearCurrentRadius(tear, 10 + 2.8 * 0.07);
  assert.ok(Math.abs(peak - 0.1) < 1e-6);
  const fading = computeTearCurrentRadius(tear, 10 + 2.8 * 0.6);
  assert.ok(fading > 0 && fading < 0.07);
  assert.equal(computeTearCurrentRadius(tear, 12.81), 0);
});

test('TearFieldState enforces 0.055 spacing, click size, and 18-tear cap', () => {
  const field = new TearFieldState(HERO_TEAR_CONFIG);
  assert.equal(field.onPointerMove(0, 0, 1.0), true);
  // Too close (< 0.055) should not add a new tear
  assert.equal(field.onPointerMove(0.02, 0.02, 1.05), false);
  assert.equal(field.tears.length, 1);

  // Move past threshold (>= 0.055)
  assert.equal(field.onPointerMove(0.08, 0.0, 1.1), true);
  assert.equal(field.tears.length, 2);

  // Click adds 0.17 radius tear lasting 4.2s
  field.onPointerClick(0.2, -0.1, 1.2);
  const clickTear = field.tears[field.tears.length - 1];
  assert.equal(clickTear.radius, 0.17);
  assert.equal(clickTear.duration, 4.2);

  // Add 25 tears -> capped at 18
  for (let i = 0; i < 25; i++) {
    field.onPointerMove(0.2 + i * 0.07, 0.1, 1.3 + i * 0.01);
  }
  assert.equal(field.tears.length, MAX_CURSOR_TEARS);

  // Night config uses 3.6s move duration
  const nightField = new TearFieldState(NIGHT_TEAR_CONFIG);
  nightField.onPointerMove(0.1, 0.1, 2.0);
  assert.equal(nightField.tears[0].duration, 3.6);
});

test('TabController auto-advances at 4.2s, pauses on hover, and stops on manual click', () => {
  let state = createTabController(4, 0);
  let res = tickTabController(state, 2100);
  state = res.state;
  assert.equal(res.didAdvance, false);
  assert.equal(getTabProgress(state), 0.5);

  // Hover pauses progress
  state = setTabBarHovered(state, true);
  res = tickTabController(state, 5000);
  assert.equal(res.didAdvance, false);
  assert.equal(res.state.activeIndex, 0);

  // Unhover resumes and advances
  state = setTabBarHovered(res.state, false);
  res = tickTabController(state, TAB_AUTO_ADVANCE_MS / 2);
  assert.equal(res.didAdvance, true);
  assert.equal(res.state.activeIndex, 1);

  // Manual click stops auto-advance
  state = selectTabManually(res.state, 3);
  assert.equal(state.activeIndex, 3);
  assert.equal(state.autoAdvanceStopped, true);
  res = tickTabController(state, 10000);
  assert.equal(res.didAdvance, false);
  assert.equal(res.state.activeIndex, 3);
});

test('Contact Sales and Sign In validators reject empty/invalid input and pass valid payloads', () => {
  const badContact = validateContactSalesForm({
    fullName: '',
    workEmail: 'not-an-email',
    company: 'A',
    teamSize: '',
    focusArea: 'Outreach',
    notes: '',
  });
  assert.ok(badContact.fullName);
  assert.ok(badContact.workEmail);
  assert.ok(badContact.company);
  assert.ok(badContact.teamSize);

  const goodContact = validateContactSalesForm({
    fullName: 'Elena Vance',
    workEmail: 'elena@orbita.io',
    company: 'Orbita Logistics',
    teamSize: '25-100',
    focusArea: 'Analytics',
    notes: 'Migrating from Salesforce.',
  });
  assert.equal(Object.keys(goodContact).length, 0);

  const badSignIn = validateSignInForm({ email: 'bad', password: '123' });
  assert.ok(badSignIn.email);
  assert.ok(badSignIn.password);

  const goodSignIn = validateSignInForm({ email: 'elena@orbita.io', password: 'correct-horse' });
  assert.equal(Object.keys(goodSignIn).length, 0);
});
