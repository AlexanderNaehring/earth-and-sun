const test = require('node:test');
const assert = require('node:assert');
const A = require('../js/astro.js');
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const DAY = { mar: 78, jun: 171, sep: 264, dec: 354 };

test('sun is overhead at the tropics on the solstices and near the equator on the equinoxes', () => {
  near(A.declination(DAY.jun), 23.44, 0.1);
  near(A.declination(DAY.dec), -23.44, 0.01);
  near(A.declination(DAY.mar), 0, 1.5);
  near(A.declination(DAY.sep), 0, 1.5);
});
test('daylight hours: long in summer, short in winter, mirrored in the south', () => {
  near(A.daylightHours(51, A.declination(DAY.jun)), 16.3, 0.2);
  near(A.daylightHours(51, A.declination(DAY.dec)), 7.7, 0.2);
  assert.ok(A.daylightHours(-29, A.declination(DAY.dec)) > 13);
  assert.equal(A.daylightHours(80, A.declination(DAY.jun)), 24);
});
test('without tilt every day has 12 hours of light', () => {
  for (const d of Object.values(DAY)) near(A.daylightHours(51, A.declination(d, 0)), 12, 1e-9);
});
test('seasons are opposite in the two hemispheres', () => {
  assert.equal(A.season(DAY.jun, 51), 'summer');
  assert.equal(A.season(DAY.jun, -29), 'winter');
  assert.equal(A.season(DAY.mar, -29), 'autumn');
});
test('sun is highest at noon and below the horizon at midnight', () => {
  near(A.altitude(51, 0, 0), 39, 1e-6);
  near(A.altitude(51, 0, 180), -39, 1e-6);
  assert.equal(A.hourAngle(12, 0), 0);
  near(A.hourAngle(3, 135), 0, 1e-9);
});
