// Pure geometry: no DOM, no three.js. Shared by the 3D stage, the sky pictures and the tests.
(function (root) {
  const RAD = Math.PI / 180;
  const TILT = 23.44;          // degrees
  const DEC_SOLSTICE = 354;    // day index of 21 Dec, 1 Jan = 0
  const mod = (a, n) => ((a % n) + n) % n;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // Angle on the orbit in radians. 0 = December solstice, counter-clockwise seen from the north.
  const orbitAngle = day => mod((day - DEC_SOLSTICE) / 365, 1) * 2 * Math.PI;

  // Latitude (degrees) where the Sun is straight overhead at noon.
  const declination = (day, tilt = TILT) =>
    Math.asin(-Math.sin(tilt * RAD) * Math.cos(orbitAngle(day))) / RAD;

  // Height of the Sun over the horizon in degrees; hourAngle in degrees, 0 = noon.
  const altitude = (lat, dec, hourAngle) => Math.asin(clamp(
    Math.sin(lat * RAD) * Math.sin(dec * RAD) +
    Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.cos(hourAngle * RAD), -1, 1)) / RAD;

  const daylightHours = (lat, dec) =>
    2 * Math.acos(clamp(-Math.tan(lat * RAD) * Math.tan(dec * RAD), -1, 1)) / RAD / 15;

  // Earth's spin (degrees) for a UTC hour, with the Sun on the -x side of the stage.
  const spinFor = utc => 180 + (utc - 12) * 15;
  const hourAngle = (utc, lon) => mod((utc - 12) * 15 + lon + 180, 360) - 180;

  // Seasons by calendar month, as children learn them.
  const NORTH = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
  const OPPOSITE = { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' };
  const month = day => new Date(Date.UTC(2025, 0, 1 + Math.floor(mod(day, 365)))).getUTCMonth();
  const season = (day, lat) => (lat >= 0 ? NORTH[month(day)] : OPPOSITE[NORTH[month(day)]]);

  const phase = h => (h < 6 || h >= 21 ? 'night' : h < 11 ? 'morning' : h < 14 ? 'noon' : h < 18 ? 'afternoon' : 'evening');

  const api = { RAD, TILT, mod, clamp, orbitAngle, declination, altitude, daylightHours, spinFor, hourAngle, month, season, phase };
  if (typeof module !== 'undefined') module.exports = api; else root.Astro = api;
})(this);
