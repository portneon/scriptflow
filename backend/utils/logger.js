// @ts-nocheck
import { AsyncLocalStorage } from 'async_hooks';
export const asyncLocalStorage = new AsyncLocalStorage();
export function getCurrentContext() {
    return asyncLocalStorage.getStore();
}
export function logEvent(level, type, message, extra = {}) {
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
