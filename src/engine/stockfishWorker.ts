import { EvalScore } from './types';

export type EngineHealth = 'loading' | 'ready' | 'restarting' | 'unavailable';

interface PendingCommand {
  kind: 'bestmove' | 'eval' | 'ready';
  fen?: string;
  resolve: (val: unknown) => void;
  reject: (err: Error) => void;
  timeoutId: ReturnType<typeof setTimeout>;
  latestScore?: EvalScore;
  bestMoveUci?: string;
}

/**
 * UCI Web Worker wrapper for Stockfish 19 Lite Single-Threaded WASM
 * served from /public/stockfish/stockfish-19-lite-single.js + .wasm.
 * Includes strict timeout guards and automatic crash recovery.
 */
export class Stockfish19Worker {
  private worker: Worker | null = null;
  private health: EngineHealth = 'loading';
  private listeners: Set<(h: EngineHealth) => void> = new Set();
  private queue: Array<() => Promise<void>> = [];
  private activeCmd: PendingCommand | null = null;
  private isProcessing = false;
  private readyPromise: Promise<void> | null = null;

  constructor() {
    if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
      this.spawnWorker();
    } else {
      this.setHealth('unavailable');
    }
  }

  public getHealth(): EngineHealth {
    return this.health;
  }

  public onHealthChange(cb: (h: EngineHealth) => void): () => void {
    this.listeners.add(cb);
    cb(this.health);
    return () => this.listeners.delete(cb);
  }

  private setHealth(h: EngineHealth) {
    this.health = h;
    for (const cb of this.listeners) cb(h);
  }

  private spawnWorker() {
    this.cleanupWorker();
    this.setHealth('loading');

    try {
      const worker = new Worker('/stockfish/stockfish-19-lite-single.js');
      this.worker = worker;

      worker.onmessage = (e: MessageEvent) => {
        const line = typeof e.data === 'string' ? e.data : String(e.data ?? '');
        this.handleLine(line);
      };

      worker.onerror = (err) => {
        console.warn('[Stockfish19] Worker error, auto-restarting:', err.message);
        this.handleCrash(new Error(err.message || 'Stockfish worker error'));
      };

      this.readyPromise = new Promise<void>((resolve, reject) => {
        const timeoutId = setTimeout(() => {
          if (this.health === 'loading') {
            this.setHealth('unavailable');
            reject(new Error('Stockfish 19 initialization timed out'));
          }
        }, 12000);

        this.activeCmd = {
          kind: 'ready',
          resolve: () => {
            clearTimeout(timeoutId);
            this.setHealth('ready');
            resolve();
          },
          reject: (err) => {
            clearTimeout(timeoutId);
            reject(err);
          },
          timeoutId,
        };

        worker.postMessage('uci');
      });
    } catch (err) {
      console.warn('[Stockfish19] Failed to create worker:', err);
      this.setHealth('unavailable');
    }
  }

  private cleanupWorker() {
    if (this.activeCmd) {
      clearTimeout(this.activeCmd.timeoutId);
      this.activeCmd = null;
    }
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // ignore terminate error
      }
      this.worker = null;
    }
  }

  private handleCrash(err: Error) {
    if (this.activeCmd) {
      const cmd = this.activeCmd;
      this.activeCmd = null;
      clearTimeout(cmd.timeoutId);
      cmd.reject(err);
    }
    this.cleanupWorker();
    this.setHealth('restarting');
    setTimeout(() => {
      this.spawnWorker();
    }, 250);
  }

  private handleLine(rawLine: string) {
    const lines = rawLine.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (
        trimmed.includes('CRITICAL ERROR') ||
        trimmed.includes('Assertion failed') ||
        trimmed.includes('RuntimeError')
      ) {
        this.handleCrash(new Error(`Stockfish rejected position: ${trimmed}`));
        return;
      }

      if (!this.activeCmd) continue;

      if (this.activeCmd.kind === 'ready') {
        if (trimmed === 'uciok') {
          this.worker?.postMessage('setoption name Hash value 16');
          this.worker?.postMessage('setoption name Threads value 1');
          this.worker?.postMessage('isready');
        } else if (trimmed === 'readyok') {
          const cmd = this.activeCmd;
          this.activeCmd = null;
          clearTimeout(cmd.timeoutId);
          cmd.resolve(true);
        }
        continue;
      }

      // Parse UCI info lines for score and PV
      if (trimmed.startsWith('info ')) {
        const depthMatch = trimmed.match(/\bdepth\s+(\d+)/);
        const cpMatch = trimmed.match(/\bscore\s+cp\s+(-?\d+)/);
        const mateMatch = trimmed.match(/\bscore\s+mate\s+(-?\d+)/);
        const pvMatch = trimmed.match(/\bpv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);

        const depth = depthMatch ? parseInt(depthMatch[1], 10) : 1;
        const isBlackToMove = this.activeCmd.fen?.includes(' b ') ?? false;
        const sign = isBlackToMove ? -1 : 1;

        if (mateMatch) {
          this.activeCmd.latestScore = {
            type: 'mate',
            value: parseInt(mateMatch[1], 10) * sign,
            depth,
            bestMoveUci: pvMatch?.[1],
            source: 'stockfish19',
          };
        } else if (cpMatch) {
          this.activeCmd.latestScore = {
            type: 'cp',
            value: parseInt(cpMatch[1], 10) * sign,
            depth,
            bestMoveUci: pvMatch?.[1],
            source: 'stockfish19',
          };
        }
      }

      if (trimmed.startsWith('bestmove ')) {
        const parts = trimmed.split(/\s+/);
        const bestMoveUci = parts[1] && parts[1] !== '(none)' ? parts[1] : undefined;
        const cmd = this.activeCmd;
        this.activeCmd = null;
        clearTimeout(cmd.timeoutId);
        const finalScore: EvalScore = cmd.latestScore ?? {
          type: 'cp',
          value: 0,
          depth: 1,
          bestMoveUci,
          source: 'stockfish19',
        };
        if (bestMoveUci && !finalScore.bestMoveUci) {
          finalScore.bestMoveUci = bestMoveUci;
        }
        cmd.resolve({ bestMoveUci, score: finalScore });
      }
    }
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const res = await task();
          resolve(res);
        } catch (err) {
          reject(err);
        }
      });
      this.drainQueue();
    });
  }

  private async drainQueue() {
    if (this.isProcessing) return;
    this.isProcessing = true;
    while (this.queue.length > 0) {
      const job = this.queue.shift();
      if (job) {
        await job();
      }
    }
    this.isProcessing = false;
  }

  public async ensureReady(): Promise<boolean> {
    if (this.health === 'ready') return true;
    if (this.health === 'unavailable') return false;
    try {
      if (this.readyPromise) {
        await this.readyPromise;
      }
      return this.getHealth() === 'ready';
    } catch {
      return false;
    }
  }

  public async getBestMove(
    fen: string,
    elo: number,
    timeoutMs = 10000
  ): Promise<{ bestMoveUci?: string; score: EvalScore }> {
    const ok = await this.ensureReady();
    if (!ok || !this.worker) {
      throw new Error('Stockfish 19 unavailable');
    }

    return this.enqueue(
      () =>
        new Promise<{ bestMoveUci?: string; score: EvalScore }>((resolve, reject) => {
          if (!this.worker) {
            reject(new Error('Stockfish worker not initialized'));
            return;
          }

          const timeoutId = setTimeout(() => {
            this.worker?.postMessage('stop');
            setTimeout(() => {
              if (this.activeCmd) {
                this.handleCrash(new Error('Stockfish search timed out'));
              }
            }, 400);
          }, timeoutMs);

          this.activeCmd = {
            kind: 'bestmove',
            fen,
            resolve: (val) => resolve(val as { bestMoveUci?: string; score: EvalScore }),
            reject,
            timeoutId,
          };

          // Configure Stockfish 19 Elo strength accurately
          if (elo >= 3200) {
            this.worker.postMessage('setoption name UCI_LimitStrength value false');
            this.worker.postMessage('setoption name Skill Level value 20');
          } else if (elo >= 1320) {
            this.worker.postMessage('setoption name UCI_LimitStrength value true');
            this.worker.postMessage(`setoption name UCI_Elo value ${Math.min(3190, Math.round(elo))}`);
          } else {
            // Below 1320 Elo: map to Skill Level 0-6 + shallow depth
            const skill = Math.max(0, Math.min(6, Math.round(((elo - 400) / 920) * 6)));
            this.worker.postMessage('setoption name UCI_LimitStrength value false');
            this.worker.postMessage(`setoption name Skill Level value ${skill}`);
          }

          this.worker.postMessage(`position fen ${fen}`);

          if (elo >= 3200) {
            this.worker.postMessage('go movetime 850 depth 14');
          } else if (elo >= 2200) {
            this.worker.postMessage('go movetime 600 depth 12');
          } else if (elo >= 1320) {
            this.worker.postMessage('go movetime 420 depth 10');
          } else if (elo >= 800) {
            this.worker.postMessage('go depth 3 movetime 200');
          } else {
            this.worker.postMessage('go depth 1 movetime 120');
          }
        })
    );
  }

  public async evaluatePosition(
    fen: string,
    depth = 10,
    timeoutMs = 8000
  ): Promise<EvalScore> {
    const ok = await this.ensureReady();
    if (!ok || !this.worker) {
      throw new Error('Stockfish 19 unavailable');
    }

    const res = await this.enqueue(
      () =>
        new Promise<{ bestMoveUci?: string; score: EvalScore }>((resolve, reject) => {
          if (!this.worker) {
            reject(new Error('Stockfish worker not initialized'));
            return;
          }

          const timeoutId = setTimeout(() => {
            this.worker?.postMessage('stop');
            setTimeout(() => {
              if (this.activeCmd) {
                this.handleCrash(new Error('Stockfish eval timed out'));
              }
            }, 400);
          }, timeoutMs);

          this.activeCmd = {
            kind: 'eval',
            fen,
            resolve: (val) => resolve(val as { bestMoveUci?: string; score: EvalScore }),
            reject,
            timeoutId,
          };

          // Always evaluate at full accuracy regardless of play Elo
          this.worker.postMessage('setoption name UCI_LimitStrength value false');
          this.worker.postMessage('setoption name Skill Level value 20');
          this.worker.postMessage(`position fen ${fen}`);
          this.worker.postMessage(`go depth ${depth} movetime 450`);
        })
    );

    return res.score;
  }

  public destroy() {
    this.cleanupWorker();
  }
}
