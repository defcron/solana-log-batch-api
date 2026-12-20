import {parseLogs} from './logs.mjs';
export function compareBatch(input) {
  if (!Array.isArray(input?.captures) || input.captures.length < 2 || input.captures.length > 20)
    throw new Error('Provide between 2 and 20 captures.');
  const captures = input.captures.map((capture, index) => {
    const {frames,warnings,lines} = parseLogs(capture);
    if (frames.length > 2000) throw new Error('Too many invocation frames.');
    const programs = new Map();
    for (const f of frames) {
      const p = programs.get(f.program) ?? {invocations:0,success:0,failed:0,incomplete:0,maxDepth:0};
      p.invocations++; p[f.status]++; p.maxDepth = Math.max(p.maxDepth,f.depth);
      programs.set(f.program,p);
    }
    return {index,lines,warnings,programs:Object.fromEntries(programs)};
  });
  const baseline = captures[0].programs;
  const own = (object, key) => Object.hasOwn(object, key) ? object[key] : null;
  const changes = captures.slice(1).map(({index,programs}) => {
    const names = [...new Set([...Object.keys(baseline),...Object.keys(programs)])].sort();
    return {index,programs:names.filter(name=>JSON.stringify(own(baseline,name))!==JSON.stringify(own(programs,name)))
      .map(program=>({program,before:own(baseline,program),after:own(programs,program)}))};
  });
  return {captures,changes};
}
