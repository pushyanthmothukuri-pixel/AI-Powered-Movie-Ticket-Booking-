import { spawn } from 'node:child_process';

const processes = [];

function start(name, cmd, args) {
  const child = spawn(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  child.on('exit', (code) => {
    console.log(`[${name}] exited with code ${code ?? 0}`);
  });
  processes.push(child);
  return child;
}

console.log('Starting CINE GO Full-Stack Environment...');
console.log('  -> FastAPI Backend: http://127.0.0.1:8000 (Docs: /docs)');
console.log('  -> Vite Frontend:   http://localhost:5173/');

start('backend', 'python', [
  '-m',
  'uvicorn',
  'backend.main:app',
  '--reload',
  '--host',
  '127.0.0.1',
  '--port',
  '8000',
]);

start('frontend', 'npm', ['run', 'dev', '--', '--port', '5173', '--strictPort']);

function shutdown() {
  for (const proc of processes) {
    try {
      proc.kill();
    } catch {
      // ignore
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
