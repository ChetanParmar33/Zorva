// Runs the API server and the shop's dev server together; Ctrl+C stops both.
import { spawn } from 'node:child_process';

const run = (ws) => spawn('npm', ['run', 'dev', '-w', ws], { stdio: 'inherit' });
const kids = [run('server'), run('client')];
const stop = () => kids.forEach((k) => k.kill('SIGTERM'));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
kids.forEach((k) => k.on('exit', (code) => code && stop()));
