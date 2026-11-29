/** Bound the entire operation, including App Check and on-device startup.
 * SDK HTTP timeouts do not necessarily bound those preliminary promises.
 * Aborting the client does not guarantee cancellation of backend billing.
 */
export async function withRequestDeadline<T>(work: (signal: AbortSignal) => Promise<T>, timeoutMs: number, signal?: AbortSignal): Promise<T> {
  signal?.throwIfAborted();
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort = () => {};
  const boundary = new Promise<never>((_resolve, reject) => {
    onAbort = () => {
      reject(signal?.reason || new DOMException('The request was aborted.', 'AbortError'));
      controller.abort();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    timer = setTimeout(() => {
      reject(new Error('The AI request timed out while waiting for authorization or the model. Your transcript is retained; please retry.'));
      controller.abort();
    }, timeoutMs);
  });
  try { return await Promise.race([boundary, work(controller.signal)]); }
  finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
}
