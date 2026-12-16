'use strict';

const { auditAnalytics } = require('./analytics.cjs');

exports.onPostBuild = async ({ constants, utils }) => {
  const metrics = await auditAnalytics(constants.PUBLISH_DIR);
  console.log('EMG_GA4_COVERAGE ' + JSON.stringify(metrics));
  if (!metrics.pages || metrics.failures.length) {
    utils.build.failBuild('GA4 HTML coverage failed; inspect EMG_GA4_COVERAGE');
  }
};
