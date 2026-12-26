/**
 * Thin JSON API client communicating with the Python backend (app.py).
 */
(function (global) {
  'use strict';

  const NumLab = (global.NumLab = global.NumLab || {});

  async function postJSON(endpoint, payload) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      return data;
    } catch (err) {
      return {
        error: `Could not reach Python backend (${endpoint}). Make sure "python app.py" is running. Details: ${err.message}`,
      };
    }
  }

  NumLab.API = { postJSON };
})(window);
