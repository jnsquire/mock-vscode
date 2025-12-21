const path = require('path');

// Run Jest programmatically using its runCLI API so the extension host can await completion.
module.exports.run = async function () {
  const { runCLI } = require('jest');
  const root = path.resolve(__dirname, '..');
  const argv = { runInBand: true };
  const { results } = await runCLI(argv, [root]);
  if (!results || results.success === false) {
    throw new Error('Jest tests failed');
  }
};
