import { useLang } from '../../src/i18n';

async function boot() {
  await useLang('en');
  await import('./Stage');
}

void boot();
