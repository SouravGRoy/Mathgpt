export const log = {
    info: (...args: unknown[]) => {
        if (process.env.NODE_ENV !== 'production') {
            console.info('[info]', ...args);
        }
    },
    warn: (...args: unknown[]) => {
        if (process.env.NODE_ENV !== 'production') {
            console.warn('[warn]', ...args);
        }
    },
    error: (...args: unknown[]) => {
        if (process.env.NODE_ENV !== 'production') {
            console.error('[error]', ...args);
        }
    }
};
