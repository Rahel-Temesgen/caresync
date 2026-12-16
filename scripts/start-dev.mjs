import { spawn } from 'node:child_process';

const root = new URL('../', import.meta.url);
const command = process.platform === 'win32' ? (process.env.ComSpec || 'cmd.exe') : 'npm';
const args = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm run dev'] : ['run', 'dev'];
const services = [
  { name: 'CareSync API', cwd: new URL('backend/', root) },
  { name: 'CareSync frontend', cwd: new URL('frontend/unified/', root) },
];
const children = services.map(({ name, cwd }) => {
  const child = spawn(command, args, { cwd, stdio: 'inherit', windowsHide: true, shell: false });
  child.once('error', (error) => { console.error(`${name} failed to start: ${error.message}`); shutdown(1); });
  child.once('exit', (code, signal) => {
    if (!stopping) {
      console.error(`${name} stopped${signal ? ` (${signal})` : ` with exit code ${code ?? 1}`}. Stopping the other service.`);
      shutdown(code || 1);
    }
  });
  return child;
});

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || child.killed) continue;
    if (process.platform === 'win32' && child.pid) spawn('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true });
    else child.kill();
  }
  setTimeout(() => process.exit(code), 500);
}
process.once('SIGINT', () => shutdown(0));
process.once('SIGTERM', () => shutdown(0));
console.log('Starting CareSync API on port 4000 and unified frontend on port 3000. Ensure the MySQL Windows service is running. Press Ctrl+C to stop both.');
