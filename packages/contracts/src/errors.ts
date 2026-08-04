import { z } from 'zod';

export const internalApiErrorCodeSchema = z.enum([
  'INVALID_REQUEST',
  'INVALID_DATASET',
  'INVALID_TRANSFORM',
  'VALIDATION_ERROR',
  'INSUFFICIENT_CREDITS',
  'RATE_LIMITED',
  'GENERATION_FAILED',
  'NOT_FOUND',
  'INTERNAL_ERROR',
]);

export const apiErrorCodeSchema = z.enum([
  'validation_error',
  'authentication_error',
  'authorization_error',
  'not_found',
  'rate_limited',
  'insufficient_credits',
  'generation_failed',
  'internal_error',
]);

const apiErrorDetailSchema = z.strictObject({
  path: z.string().min(1),
  message: z.string().min(1),
});

export const apiErrorEnvelopeSchema = z.strictObject({
  error: z.strictObject({
    code: apiErrorCodeSchema,
    message: z.string().trim().min(1).max(1_000),
    requestId: z.string().trim().min(1).max(256).optional(),
    details: z.array(apiErrorDetailSchema).max(100).optional(),
  }),
});

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;
export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;
export type InternalApiErrorCode = z.infer<typeof internalApiErrorCodeSchema>;

export class PlotlumeValidationError extends Error {
  readonly code: InternalApiErrorCode;
  readonly details: readonly z.infer<typeof apiErrorDetailSchema>[];

  constructor(
    code: Extract<
      InternalApiErrorCode,
      'INVALID_DATASET' | 'INVALID_TRANSFORM' | 'INVALID_REQUEST' | 'VALIDATION_ERROR'
    >,
    message: string,
    details: readonly z.infer<typeof apiErrorDetailSchema>[] = [],
  ) {
    super(message);
    this.name = 'PlotlumeValidationError';
    this.code = code;
    this.details = details;
  }
}
