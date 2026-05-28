/**
 * 简易内存任务队列（无需 Redis）
 * - 限制并发数，避免 CPU 过载
 * - 失败自动重试
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TaskFn = () => Promise<any>;

interface QueueTask {
  id: string;
  fn: TaskFn;
  retriesLeft: number;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

interface TaskQueueOptions {
  concurrency?: number;
  maxRetries?: number;
}

export class TaskQueue {
  private readonly concurrency: number;
  private readonly maxRetries: number;
  private running = 0;
  private readonly pending: QueueTask[] = [];
  private readonly active = new Set<string>();

  constructor(options: TaskQueueOptions = {}) {
    this.concurrency = options.concurrency ?? 2;
    this.maxRetries = options.maxRetries ?? 1;
  }

  /** 入队一个任务，返回其结果 Promise */
  enqueue<T>(id: string, fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const task: QueueTask = {
        id,
        fn,
        retriesLeft: this.maxRetries,
        resolve: resolve as (v: unknown) => void,
        reject,
      };
      this.pending.push(task);
      this.flush();
    });
  }

  /** 当前运行中的任务数 */
  get activeCount(): number {
    return this.running;
  }

  /** 等待中的任务数 */
  get pendingCount(): number {
    return this.pending.length;
  }

  private flush(): void {
    while (this.running < this.concurrency && this.pending.length > 0) {
      const task = this.pending.shift()!;
      this.running++;
      this.active.add(task.id);
      this.runTask(task);
    }
  }

  private async runTask(task: QueueTask): Promise<void> {
    try {
      const result = await task.fn();
      task.resolve(result);
    } catch (err) {
      if (task.retriesLeft > 0) {
        task.retriesLeft--;
        this.pending.unshift(task);
      } else {
        task.reject(err);
      }
    } finally {
      this.running--;
      this.active.delete(task.id);
      this.flush();
    }
  }
}

/** 全局 AI 分析队列实例（并发 2） */
export const aiTaskQueue = new TaskQueue({ concurrency: 2, maxRetries: 1 });
