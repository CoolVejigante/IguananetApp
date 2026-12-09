/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Lazy glTF validation client using on-demand Web Worker + dynamic import fallback
 */

import type { GltfValidationReport } from 'gltf-validator';

interface WorkerResponse {
  id: number;
  ok: boolean;
  report?: GltfValidationReport;
  error?: string;
}

let workerInstance: Worker | null = null;
let workerFailed = false;
let requestCounter = 0;

const pendingRequests = new Map<
  number,
  {
    resolve: (report: GltfValidationReport) => void;
    reject: (err: Error) => void;
  }
>();

const getWorker = (): Worker | null => {
  if (workerFailed || typeof Worker === 'undefined') return null;
  if (workerInstance) return workerInstance;

  try {
    const worker = new Worker(new URL('./gltfValidator.worker.ts', import.meta.url), {
      type: 'module'
    });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const { id, ok, report, error } = event.data;
      const pending = pendingRequests.get(id);
      if (!pending) return;
      pendingRequests.delete(id);
      if (ok && report) {
        pending.resolve(report);
      } else {
        pending.reject(new Error(error || 'glTF validation failed'));
      }
    };
    worker.onerror = () => {
      workerFailed = true;
      workerInstance = null;
      pendingRequests.forEach((p) => p.reject(new Error('glTF validator worker error')));
      pendingRequests.clear();
    };
    workerInstance = worker;
    return worker;
  } catch {
    workerFailed = true;
    return null;
  }
};

export async function validateGlbBytes(
  buffer: ArrayBuffer,
  uri?: string
): Promise<GltfValidationReport> {
  const bytesCopy = new Uint8Array(buffer.slice(0));
  const worker = getWorker();

  if (worker) {
    const id = ++requestCounter;
    return new Promise<GltfValidationReport>((resolve, reject) => {
      pendingRequests.set(id, { resolve, reject });
      try {
        worker.postMessage({ id, bytes: bytesCopy, uri }, [bytesCopy.buffer]);
      } catch {
        pendingRequests.delete(id);
        import('gltf-validator')
          .then((mod) => mod.validateBytes(new Uint8Array(buffer.slice(0)), { ...(uri ? { uri } : {}), maxIssues: 0 }))
          .then(resolve)
          .catch(reject);
      }
    });
  }

  const mod = await import('gltf-validator');
  return mod.validateBytes(bytesCopy, {
    ...(uri ? { uri } : {}),
    maxIssues: 0
  });
}

export function hasExternalGltfResources(gltfJsonText: string): boolean {
  try {
    const parsed = JSON.parse(gltfJsonText) as {
      buffers?: Array<{ uri?: string }>;
      images?: Array<{ uri?: string }>;
    };
    const isExternalUri = (uri?: string) =>
      typeof uri === 'string' && uri.trim().length > 0 && !uri.trim().startsWith('data:');

    const hasExternalBuffer = Array.isArray(parsed.buffers)
      ? parsed.buffers.some((b) => isExternalUri(b?.uri))
      : false;
    const hasExternalImage = Array.isArray(parsed.images)
      ? parsed.images.some((img) => isExternalUri(img?.uri))
      : false;

    return hasExternalBuffer || hasExternalImage;
  } catch {
    return false;
  }
}
