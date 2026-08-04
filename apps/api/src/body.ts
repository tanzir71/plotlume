export class BodyTooLargeError extends Error {
  constructor() {
    super('Request body exceeds 256 KiB');
    this.name = 'BodyTooLargeError';
  }
}

export async function readLimitedBody(request: Request, maximumBytes: number): Promise<string> {
  const declaredLength = request.headers.get('Content-Length');
  if (declaredLength !== null) {
    const parsedLength = Number(declaredLength);
    if (Number.isFinite(parsedLength) && parsedLength > maximumBytes) {
      throw new BodyTooLargeError();
    }
  }
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let byteLength = 0;
  let body = '';
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    byteLength += chunk.value.byteLength;
    if (byteLength > maximumBytes) {
      await reader.cancel();
      throw new BodyTooLargeError();
    }
    body += decoder.decode(chunk.value, { stream: true });
  }
  return body + decoder.decode();
}
