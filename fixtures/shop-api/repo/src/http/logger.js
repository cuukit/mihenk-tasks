export function createLogger({ enabled }) {
  const write = (level, message, fields) => {
    if (!enabled && level !== 'error') return;
    const line = JSON.stringify({ level, message, ...fields, at: new Date().toISOString() });
    process.stderr.write(`${line}\n`);
  };
  return {
    info: (message, fields = {}) => write('info', message, fields),
    error: (message, fields = {}) => write('error', message, fields),
  };
}
