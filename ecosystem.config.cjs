module.exports = {
  apps: [
    {
      name: 'skybot',
      script: 'apps/bot/dist/index.js',
      cwd: __dirname,
      node_args: '--env-file-if-exists=.env',
      // Stay off after the shutdown command, which exits with 0.
      stop_exit_codes: [0],
      // Give up on a setup mistake, such as a missing intent, but sit out a short network outage.
      min_uptime: '30s',
      restart_delay: 10_000,
      max_restarts: 30,
    },
  ],
};
