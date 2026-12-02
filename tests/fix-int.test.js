'use strict';
/* Integrator (DECISIONS 110), fix plan §1.6: the last engine run is a real time, and it survives a feed cut. While the
   Hakeem feed is cut the server withholds the forecast; the top bar must still show when the engine last ran, never
   «لم يعمل بعد». While a forecast exists, the time equals its computed_at (as fix-s1 checks). */
const test = require('node:test');
const assert = require('node:assert');
const { startServer, rawHttp } = require('./helpers.js');

test('integration §1.6: the last engine run survives a feed cut', async () => {
  const srv = await startServer({ testFullState: false });
  const port = srv.httpPort;
  const jar = { cookie: null };
  try {
    assert.equal((await rawHttp(port, 'POST', '/session/signin', { role: 'icu' }, jar)).status, 200);
    const state = async () => (await rawHttp(port, 'GET', '/state', undefined, jar)).json;
    const before = await state();
    assert.ok(before.forecast, 'a forecast at start');
    assert.equal(before.times.engine_run_at, before.forecast.computed_at);

    assert.equal((await rawHttp(port, 'POST', '/feed/disconnect', {}, jar)).status, 200);
    const cut = await state();
    assert.equal(cut.forecast, null, 'no forecast while the feed is cut');
    assert.equal(cut.times.engine_run_at, before.times.engine_run_at, 'the last run, not «لم يعمل بعد»');

    assert.equal((await rawHttp(port, 'POST', '/feed/reconnect', {}, jar)).status, 200);
    const back = await state();
    assert.ok(back.forecast, 'the forecast is back');
    assert.equal(back.times.engine_run_at, back.forecast.computed_at);
  } finally {
    await srv.close();
  }
});
