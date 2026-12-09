/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Lazy Web Worker for official Khronos gltf-validator (keeps main UI & WebGL thread unblocked)
 */

import type { GltfValidationReport } from 'gltf-validator';

interface ValidateWorkerRequest {
  id: number;
  bytes: Uint8Array;
  uri?: string;
}

type ValidateWorkerResponse =
  | { id: number; ok: true; report: GltfValidationReport }
  | { id: number; ok: false; error: string };

let validatorPromise: Promise<typeof import('gltf-validator')> | null = null;

const getValidator = () => {
  if (!validatorPromise) {
    validatorPromise = import('gltf-validator');
  }
  return validatorPromise;
};

self.onmessage = async (event: MessageEvent<ValidateWorkerRequest>) => {
  const { id, bytes, uri } = event.data;
  try {
    const validator = await getValidator();
    const report = await validator.validateBytes(bytes, {
      ...(uri ? { uri } : {}),
      maxIssues: 0
    });
    const payload: ValidateWorkerResponse = { id, ok: true, report };
    self.postMessage(payload);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : typeof err === 'string' ? err : 'Validation error';
    const payload: ValidateWorkerResponse = { id, ok: false, error: message };
    self.postMessage(payload);
  }
};
