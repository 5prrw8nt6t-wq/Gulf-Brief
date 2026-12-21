// Node's built-in fetch ignores HTTPS_PROXY unless the runtime is told to read it,
// and that can only be decided at startup. If a proxy is configured and we were not
// started with the flag, re-exec ourselves once with it. A no-op when no proxy is
// set — which is the case on GitHub Actions — and portable, unlike prefixing the
// variable in an npm script.
import { spawnSync } from 'node:child_process';

const proxied = process.env.HTTPS_PROXY || process.env.https_proxy
             || process.env.HTTP_PROXY  || process.env.http_proxy;

if (proxied && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' },
  });
  process.exit(r.status ?? 1);
}
