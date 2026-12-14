import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const root=new URL("../",import.meta.url);
const read=f=>readFile(new URL(f,root),"utf8");
test("gallery and standalone route import one contained component",async()=>{
  const [gallery,demo]=await Promise.all(["index.html","reach-bracket/index.html"].map(read));
  assert.match(gallery,/src="\.\/reach-bracket\/reach-bracket\.js"/);
  assert.match(demo,/src="\.\/reach-bracket\.js"/);
  for(const html of [gallery,demo]){
    assert.match(html,/<slate-reach-bracket\b/);assert.doesNotMatch(html,/<(?:script|link)[^>]+(?:src|href)="https?:/i);
  }
});
test("both package layouts resolve local dependency-free entry points",async()=>{
  for(const dir of ["","reach-bracket/"]){
    const pkg=JSON.parse(await read(dir+"package.json"));
    assert.equal(pkg.dependencies,undefined);
    assert.ok(pkg.files.includes(pkg.exports["."].slice(2)));
    assert.match(await read(dir+pkg.exports["."]),/export class ReachBracket/);
    assert.equal(await read(dir+"LICENSE"),await read("LICENSE"));
  }
});
