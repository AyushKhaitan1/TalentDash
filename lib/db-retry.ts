/**
 * Utility to execute a database query with automatic retries for transient connection errors.
 */
export async function queryDbWithRetry<T>(
  queryFn: () => Promise<T>,
  retries = 6,
  delay = 300
): Promise<T> {
  let lastError: unknown;
  
  for (let i = 0; i < retries; i++) {
    try {
      return await queryFn();
    } catch (err: unknown) {
      lastError = err;
      
      const errMsg = err instanceof Error ? err.message : String(err);
      const errCode = (err && typeof err === 'object' && 'code' in err) ? (err as { code: unknown }).code : undefined;
      
      const isConnectionError = 
        errMsg.includes('Connection terminated unexpectedly') || 
        errMsg.includes('closed the connection') ||
        errMsg.includes('reach database server') ||
        errMsg.includes('P1017') ||
        errMsg.includes('P1001') ||
        errMsg.includes('P1012') ||
        errCode === 'P1017' ||
        errCode === 'P1001';

      if (isConnectionError && i < retries - 1) {
        const backoffDelay = Math.round(delay * Math.pow(1.5, i));
        console.warn(
          `Database query failed (attempt ${i + 1}/${retries}) due to connection issue. Retrying in ${backoffDelay}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, backoffDelay));
        continue;
      }
      throw err;
    }
  }
  
  throw lastError;
}
