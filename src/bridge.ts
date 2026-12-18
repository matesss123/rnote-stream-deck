import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import type { Command } from './catalog.ts';

type Operation = Command | 'preferences' | 'status' | 'calibrate';
type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void; timer: NodeJS.Timeout };

// One connection per plugin instance. The bridge processes one request at
// a time. Kill a stalled child instead of replaying input on a later window.
export class Bridge {
  private child?: ChildProcessWithoutNullStreams;
  private sequence = 0;
  private pending = new Map<number, Pending>();
  private setup = false;

  private readonly exe: string;

  constructor(exe = fileURLToPath(new URL('./RnoteBridge.exe', import.meta.url))) {
    this.exe = exe;
  }

  private start() {
    const child = spawn(this.exe, [], { stdio: 'pipe', windowsHide: true });
    this.child = child;
    const stop = () => { if (child === this.child) this.dispose(); };
    child.on('error', stop);
    child.stdin.on('error', stop);
    child.on('exit', stop);
    child.stderr.resume();
    createInterface({ input: child.stdout }).on('line', line => {
      if (this.child !== child) return;
      try {
        const response = JSON.parse(line);
        const request = this.pending.get(response.id);
        if (!request) return;
        this.pending.delete(response.id);
        clearTimeout(request.timer);
        if (response.ok === true) request.resolve(response.result);
        else request.reject(Error(typeof response.error === 'string' ? response.error : 'unavailable'));
      } catch {
        stop();
      }
    });
    return child;
  }

  async send(action: Operation, slot = 0, language = 'en'): Promise<unknown> {
    if (this.setup || this.pending.size >= 4) throw Error('busy');
    const child = this.child || this.start();
    const id = ++this.sequence;
    const calibrating = action === 'calibrate';
    if (calibrating) this.setup = true;
    try {
      return await new Promise((resolve, reject) => {
        const timer = setTimeout(() => this.dispose(), calibrating ? 150000 : 3500);
        this.pending.set(id, { resolve, reject, timer });
        child.stdin.write(JSON.stringify({ id, action, slot, language, issued: Date.now() }) + '\n');
      });
    } finally {
      if (calibrating) this.setup = false;
    }
  }

  dispose() {
    const child = this.child;
    this.child = undefined;
    if (child && child.exitCode === null) child.kill();
    for (const { reject, timer } of this.pending.values()) {
      clearTimeout(timer);
      reject(Error('unavailable'));
    }
    this.pending.clear();
  }
}
