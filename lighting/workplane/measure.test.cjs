"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {fields,pairs,api}=vm.runInNewContext(["samples","measure"].map(k=>fs.readFileSync(path.join(__dirname,k+".js"),"utf8")).join("\n")+
  "\n;({fields:workplaneSamples,pairs:daylightPairs,api:measurements})");
const near=(v,expected,eps=.001)=>assert.ok(Math.abs(v-expected)<eps,v+" ≠ "+expected);
test("six independent 9 by 5 fields and 79 daylight locations",()=>{
  assert.ok(api.correct(fields,pairs));
  assert.equal(fields.flat().length,270);assert.equal(new Set(fields.map(f=>f.join())).size,6);
  assert.equal(pairs.reduce((s,row)=>s+row.length-2,0),237);
  const bad=structuredClone(fields);bad[0][1]=null;
  assert.ok(!api.correct(bad,pairs));
  const dup=structuredClone(pairs);dup[0]=dup[1];
  assert.ok(!api.correct(fields,dup));
  assert.ok(!api.correct(fields,pairs.slice(1)));
});
test("the spatial interpolant passes through all samples and stays inside the grid",()=>{
  for(const field of fields){
    for(let i=0;i<45;i++)near(api.value(field,...api.xy(i)),field[i],1e-7);
    for(let y=-40;y<40;y+=20)for(let x=-80;x<80;x+=20){
      const corners=[0,1,2,3].map(i=>api.value(field,x+(i%2)*20,y+(i>>1)*20));
      near(api.value(field,x+10,y+10),corners.reduce((s,n)=>s+n,0)/4);
    }
    for(const [x,y] of [[81,0],[0,42],[0,-41],[-83,5]])assert.equal(api.value(field,x,y),null)
  }
});
test("a higher mean does not imply a more even desk",()=>{
  const [a,b,c,d,e,f]=fields.map(api.stat);
  near(a.average,291.001);near(b.average,267.947);near(f.average,368.878);
  near(b.uniformity,.667);near(f.uniformity,.531);
  assert.ok(b.uniformity>c.uniformity&&c.uniformity>d.uniformity&&d.uniformity>e.uniformity&&e.uniformity>f.uniformity);
  assert.ok(b.uniformity>a.uniformity&&b.min>a.min);
  assert.equal(Math.round(fields[5][22]-fields[1][22]),209);
  assert.equal(Math.round(fields[5][44]-fields[1][44]),17);
});
test("daylight error is simulated minus measured, including both signs",()=>{
  const results=[["12F",39,[48,-91,-138]],["14F",40,[30,-50,-72]]];
  for(const [floor,count,peaks]of results)for(const [time,error]of peaks.entries()){
    const d=api.daylight(pairs,floor,time);
    assert.equal(d.rows.length,count);assert.equal(d.peak.error,error);
    for(const r of d.rows)assert.equal(r.error,r.model-r.actual);
    assert.ok(Math.abs(d.model-d.actual)<=d.mae);
  }
  const d=api.daylight(pairs,"12F",2);
  assert.equal(d.peak.key,"Z4-5");assert.equal(d.peak.actual,694);assert.equal(d.peak.model,556);
  near(d.actual,221.026);near(d.model,225.103);near(d.mae,28.641);
});
test('paired changes retain the same grid index and skip absent directions',()=>{
 const a=fields[1]
 for(const [j,count] of [[2,16],[3,1],[4,0],[5,0]]){
  const r=api.changes(a,fields[j])
  assert.equal(r.darker,count)
  assert.equal(r.loss<0,count===0)
  assert.ok(api.stat(fields[j]).average>api.stat(a).average)
  assert.equal(r.values[r.gain],Math.max(...r.values))
 }
 assert.equal(api.changes(a,a).gain,-1)
 assert.equal(api.changes(fields[0],a).darker,43)
})
