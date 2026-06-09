// @ts-nocheck
import { AsyncLocalStorage } from 'async_hooks';

export const asyncLocalStorage = new AsyncLocalStorage<{ requestId: string, method: string, pathname: string }>();

export function getCurrentContext() {
  return asyncLocalStorage.getStore();
}

export function logEvent(level: string, type: string, message: string, extra: any = {}) {
  const context = getCurrentContext();
  const logObj = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    type: type.toUpperCase(),
    requestId: context?.requestId || 'SYSTEM',
    method: context?.method || '-',
    api: context?.pathname || '-',
    message: message,
    ...extra
  };
  console.log(JSON.stringify(logObj));
}
