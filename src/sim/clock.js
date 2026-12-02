'use strict';
/* The simulation clock: fixed at Thu 26/11/2026 09:30, Amman time (addendum 1, B). No timer and no control moves it.
   The server, the HL7 receiver (for the OR-list time window) and the Hakeem simulator all read it from here. */
const CLOCK_ISO = '2026-11-26T09:30:00+03:00';
const CLOCK = new Date(CLOCK_ISO);

module.exports = { CLOCK, CLOCK_ISO };
