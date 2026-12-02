// Briše testne korisnike (*@test.invalid) i njihove pse/upite preko wp-cli kontejnera.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TESTS_DIR = fileURLToPath(new URL('.', import.meta.url));

export function cleanupTestUsers() {
  const out = execFileSync('docker', [
    'run', '--rm', '--volumes-from', 'atsiladidogsitter-wordpress-1', '--network', 'atsiladidogsitter_default', '--user', '33:33',
    '-v', `${TESTS_DIR}:/seed`, '-e', 'WORDPRESS_DB_HOST=db', '-e', 'WORDPRESS_DB_USER=wordpress', '-e', 'WORDPRESS_DB_PASSWORD=wordpress', '-e', 'WORDPRESS_DB_NAME=wordpress',
    'wordpress:cli', 'wp', 'eval-file', '/seed/cleanup-test-users.php',
  ], { env: { ...process.env, MSYS_NO_PATHCONV: '1' } }).toString();
  console.log(out.trim());
}
