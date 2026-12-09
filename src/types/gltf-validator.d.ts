/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Strict TypeScript definitions for official Khronos gltf-validator (v2.0.0-dev.3.10)
 * Based strictly on verified report fields and validation.schema.json
 */

declare module 'gltf-validator' {
  export type GltfIssueSeverity = 0 | 1 | 2 | 3;

  export interface GltfValidationMessage {
    code: string;
    message: string;
    severity: GltfIssueSeverity;
    pointer?: string;
    offset?: number;
  }

  export interface GltfValidationIssues {
    numErrors: number;
    numWarnings: number;
    numInfos: number;
    numHints: number;
    messages: GltfValidationMessage[];
    truncated: boolean;
  }

  export interface GltfResourceImageInfo {
    width: number;
    height: number;
    format?: 'rgb' | 'rgba' | 'luminance' | 'luminance-alpha';
    primaries?: 'srgb' | 'custom';
    transfer?: 'linear' | 'srgb' | 'custom';
    bits?: number;
  }

  export interface GltfResourceInfo {
    pointer: string;
    mimeType?: string;
    storage?: 'data-uri' | 'buffer-view' | 'glb' | 'external';
    byteLength?: number;
    uri?: string;
    image?: GltfResourceImageInfo;
  }

  export interface GltfValidationAssetInfo {
    version: string;
    minVersion?: string;
    generator?: string;
    extensionsUsed?: string[];
    extensionsRequired?: string[];
    resources?: GltfResourceInfo[];
    animationCount?: number;
    materialCount?: number;
    hasMorphTargets?: boolean;
    hasSkins?: boolean;
    hasTextures?: boolean;
    hasDefaultScene?: boolean;
    drawCallCount?: number;
    totalVertexCount?: number;
    totalTriangleCount?: number;
    maxUVs?: number;
    maxInfluences?: number;
    maxAttributes?: number;
  }

  export interface GltfValidationReport {
    uri?: string;
    mimeType?: 'model/gltf+json' | 'model/gltf-binary';
    validatorVersion: string;
    validatedAt?: string;
    issues: GltfValidationIssues;
    info?: GltfValidationAssetInfo;
  }

  export interface GltfValidationOptions {
    uri?: string;
    format?: 'glb' | 'gltf';
    writeTimestamp?: boolean;
    maxIssues?: number;
    ignoredIssues?: string[];
    onlyIssues?: string[];
    severityOverrides?: Record<string, GltfIssueSeverity>;
  }

  export function version(): string;
  export function supportedExtensions(): string[];
  export function validateBytes(
    data: Uint8Array,
    options?: GltfValidationOptions
  ): Promise<GltfValidationReport>;
  export function validateString(
    json: string,
    options?: GltfValidationOptions
  ): Promise<GltfValidationReport>;
}
