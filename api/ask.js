// POST /api/ask — Vercel runs this file as a function. server.js uses it
// too, so the site works the same on Vercel and on localhost.
const { askAI } = require('../ai');
const { endpoint } = require('./_shared');

module.exports = endpoint(askAI);
