export function parseLogs(input) {
  const data = typeof input === 'string' ? JSON.parse(input) : input;
  const root = data?.result ?? data;
  const logs = Array.isArray(root) ? root : root?.meta?.logMessages ?? root?.value?.logs ?? root?.logs;
  if (!Array.isArray(logs) || !logs.every(x => typeof x === 'string'))
    throw new Error('Provide a JSON log array, transaction result, or simulation result with logs.');
  const frames = [], stack = [], warnings = [];
  for (const [index,line] of logs.entries()) {
    let m = /^Program (\S+) invoke \[(\d+)\]$/.exec(line);
    if (m) {
      const depth = Number(m[2]);
      if (depth !== stack.length + 1) warnings.push('Unexpected invocation depth at line '+(index+1));
      const frame = {program:m[1],depth,start:index+1,end:null,status:'incomplete',messages:[]};
      frames.push(frame); stack.push(frame); continue;
    }
    m = /^Program (\S+) (success|failed:.*)$/.exec(line);
    if (m) {
      const frame = stack.at(-1);
      if (!frame || frame.program !== m[1]) { warnings.push('Unmatched completion at line '+(index+1)); continue; }
      frame.status = m[2] === 'success' ? 'success' : 'failed';
      frame.end = index+1;
      if (frame.status === 'failed') frame.messages.push(m[2]);
      stack.pop(); continue;
    }
    if (stack.length) stack.at(-1).messages.push(line);
  }
  if (stack.length) warnings.push('Log ends with '+stack.length+' incomplete invocation(s).');
  return {frames,warnings,lines:logs.length};
}
