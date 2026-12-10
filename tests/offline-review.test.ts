import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const template = readFileSync("src/app/offline-worker.js", "utf8");
const version = "0123456789abcdef";
function worker(scope: string) {
  const prefix = "tillaudit-" + scope + "-";
  const current = prefix + version;
  const old = prefix + "1111111111111111";
  const neighbour = prefix + "another-app/-2222222222222222";
  const addAll = vi.fn();
  const remove = vi.fn();
  const skipWaiting = vi.fn();
  const claim = vi.fn();
  const listeners = new Map<string,(event: {waitUntil(work: Promise<void>): void})=>void>();
  runInNewContext(template.replace('"OFFLINE_VERSION"',JSON.stringify(version))
    .replace('["OFFLINE_FILES"]','["index.html","history/index.txt","_next/static/main.js"]'), {
    URL, Request, self: {registration:{scope},clients:{claim},skipWaiting,
      addEventListener:(name:string, fn: Parameters<typeof listeners.set>[1])=>listeners.set(name,fn)},
    caches: {open:async()=>({addAll}),keys:async()=>[old,current,neighbour],delete:remove},
  });
  async function dispatch(name: string) {
    let work: Promise<void> | undefined;
    listeners.get(name)!({waitUntil: task => { work=task; }});
    await work;
  }
  return {dispatch,addAll,remove,skipWaiting,claim,old};
}
it.each(["/","/tillaudit/"])("installs fresh relative assets and waits for existing clients under %s", path => {
  const scope="https://example.test"+path;
  const w=worker(scope);
  return w.dispatch("install").then(()=>{
    const requests=w.addAll.mock.calls[0]![0] as Request[];
    expect(requests.map(r=>r.url)).toEqual(["index.html","history/index.txt","_next/static/main.js"].map(file=>scope+file));
    expect(requests.every(r=>r.cache==="reload")).toBe(true);
    expect(w.skipWaiting).not.toHaveBeenCalled();
  });
});
it("removes only earlier versions owned by the activating scope", async () => {
  const w=worker("https://example.test/");
  await w.dispatch("activate");
  expect(w.remove.mock.calls).toEqual([[w.old]]);
  expect(w.claim).toHaveBeenCalledOnce();
});
it("includes the static publishing marker for underscore-prefixed assets", () => {
  expect(existsSync("public/.nojekyll")).toBe(true);
});
