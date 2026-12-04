import test from "node:test";
import assert from "node:assert/strict";
import {planManualTabRows,planManualPlusPlacement,verifyManualPlusPlacement,planManualDropPlacement,verifyManualDropPlacement} from "../src/algorithms/manual-tab-rows.mjs";
import {planAdaptiveTabRows,normalizeAutomaticTabRows} from "../src/algorithms/tab-overflow.mjs";

const plan=(widths,sides,leftCapacity,rightCapacity,plusWidth=36,gap=3)=>
  planManualTabRows({widths,sides,leftCapacity,rightCapacity,plusWidth,gap});
const slots=(p,id)=>p.regions.find(r=>r.id===id)?.slots;
const plus=s=>"plus-"+s;

test("approved mirrored two-row examples and independent plus controls",()=>{
  const p=plan(Array(10).fill(36),[...Array(5).fill("left"),...Array(5).fill("right")],75,75);
  // Native left [6,4,3,2,1], right [1,2,3,4,5].
  const labels=[6,4,3,2,1,1,2,3,4,5];
  const label=id=>slots(p,id).map(i=>typeof i==="number"?labels[i]:"+");
  assert.deepEqual(label("top-left"),[2,1]);
  assert.deepEqual(label("bottom-left"),["+",6,4,3]);
  assert.deepEqual(label("top-right"),[1,2]);
  assert.deepEqual(label("bottom-right"),[3,4,5,"+"]);
});

test("interleaving preserves native relative order; one overflowing side uses full lower region",()=>{
  const p=plan([36,36,36,36,36],["left","right","left","left","right"],75,114);
  assert.deepEqual(slots(p,"top-left"),[2,3]);
  assert.deepEqual(slots(p,"top-right"),[1,4,plus("right")]);
  assert.deepEqual(p.regions[2],{id:"bottom",side:"left",slots:[plus("left"),0]});
  assert.equal(p.regions.length,3);
});

test("a large nearest group moves intact with its entire outer suffix",()=>{
  const p=plan([36,100,36],["left","left","right"],75,75);
  assert.deepEqual(slots(p,"top-left"),[]);
  assert.deepEqual(slots(p,"bottom"),[plus("left"),0,1]);
  assert.deepEqual(slots(p,"top-right"),[2,plus("right")]);
});

test("plus-only overflow, empty sides, exact gap thresholds and zero capacity",()=>{
  assert.deepEqual(slots(plan([36],["right"],36,74),"bottom"),[plus("right")]);
  assert.deepEqual(slots(plan([36],["right"],36,75),"top-right"),[0,plus("right")]);
  const empty=plan([],[],36,36);
  assert.deepEqual(empty.regions.map(r=>r.slots),[[plus("left")],[plus("right")]]);
  assert.equal(empty.hasSecondRow,false);
  const zero=plan([],[],0,0);
  assert.deepEqual(zero.regions.map(r=>r.slots),[[],[],[plus("left")],[plus("right")]]);
});

test("manual conserves every unit and control, maintains side/order and fits upper capacities",()=>{
  for(const n of [0,1,2,17,120]){
    const widths=Object.freeze(Array.from({length:n},(_,i)=>i%5===0?100:36));
    const sides=Object.freeze(widths.map((_,i)=>i%3===0?"left":"right"));
    for(let cap=0;cap<=520;cap+=7){
      const p=plan(widths,sides,cap,520-cap);
      const all=p.regions.flatMap(r=>r.slots);
      assert.deepEqual(all.filter(x=>typeof x==="number").sort((a,b)=>a-b),widths.map((_,i)=>i));
      assert.deepEqual(all.filter(x=>typeof x==="string").sort(),[plus("left"),plus("right")]);
      assert.deepEqual(p.sides,sides);
      for(const side of ["left","right"]){
        const rows=p.regions.filter(r=>r.side===side);
        const sequence=rows.flatMap(r=>side==="left"?[...r.slots].reverse():r.slots);
        const expected=widths.map((_,i)=>i).filter(i=>sides[i]===side);
        if(side==="left")expected.reverse();
        assert.deepEqual(sequence,[...expected,plus(side)]);
        const top=rows[0].slots;
        assert.ok(top.reduce((n,x)=>n+(typeof x==="number"?widths[x]:36),0)+Math.max(0,top.length-1)*3<=(side==="left"?cap:520-cap));
      }
      assert.equal(p.hasSecondRow,p.regions.length>2);
      assert.deepEqual(p,plan(widths,sides,cap,520-cap));
    }
  }
});

test("automatic adapter preserves actual legacy allocations and exact lower provenance",()=>{
  const widths=[36,100,36,36,100,36],groups=widths.map(w=>w>36);
  for(let boundary=0;boundary<=widths.length;boundary++)for(let available=0;available<=800;available+=7){
    const legacy=planAdaptiveTabRows(widths,groups,boundary,available,180,36);
    const p=normalizeAutomaticTabRows(legacy,widths.length,boundary);
    assert.deepEqual(slots(p,"top-left"),legacy.topLeft);
    assert.deepEqual(slots(p,"top-right"),[...legacy.topRight,...(legacy.topPlus?[plus("right")]:[])]);
    assert.deepEqual(slots(p,"bottom"),legacy.hasSecondRow?[...legacy.lower,...(legacy.topPlus?[]:[plus("right")])]:undefined);
    assert.deepEqual(p.sides,widths.map((_,i)=>i<boundary?"left":"right"));
    assert.equal(p.hasSecondRow,legacy.hasSecondRow);
  }
});

test("invalid or incomplete snapshots fail closed instead of inventing placement",()=>{
  for(const [widths,sides] of [[[36],[]],[[36],["unknown"]],[[NaN],["left"]],[Array(1),["left"]],[[36],Array(1)]])
    assert.throws(()=>plan(widths,sides,75,75),TypeError);
  assert.throws(()=>plan([],[],-1,75),TypeError);
  assert.throws(()=>plan([],[],75,75,0),TypeError);
  const auto={topLeft:[0],topRight:[1],lower:[],topPlus:true,hasSecondRow:false};
  assert.throws(()=>normalizeAutomaticTabRows(auto,2,0),TypeError);
  assert.throws(()=>normalizeAutomaticTabRows({...auto,lower:[1],hasSecondRow:true},2,1),TypeError);
  assert.throws(()=>normalizeAutomaticTabRows({...auto,topRight:[]},2,1),TypeError);
  assert.throws(()=>normalizeAutomaticTabRows({...auto,topPlus:false},2,1),TypeError);
});

test("explicit plus corrects native insert-after-active to outer same-side position",()=>{
  const [l2,l1,r1,r2,n]=Array.from({length:5},()=>({}));
  const existing=[{unit:l2,side:"left"},{unit:l1,side:"left"},{unit:r1,side:"right"},{unit:r2,side:"right"}];
  const after=[l2,l1,n,r1,r2],p=planManualPlusPlacement({existing,after,created:n,side:"left"});
  assert.equal(p.status,"planned");assert.equal(p.move.native,l2);assert.equal(p.move.before,true);
  assert.equal(verifyManualPlusPlacement(p,after),false);
  assert.equal(verifyManualPlusPlacement(p,[n,l2,l1,r1,r2]),true);
  const right=planManualPlusPlacement({existing,after,created:n,side:"right"});
  assert.equal(right.move.native,r2);assert.equal(right.move.before,false);
  assert.equal(verifyManualPlusPlacement(right,[l2,l1,r1,r2,n]),true);
});
test("outer logical order needs no global adjacency or move on an empty side",()=>{
  const [a,b,c,n]=Array.from({length:4},()=>({}));
  const existing=[{unit:a,side:"right"},{unit:b,side:"left"},{unit:c,side:"right"}];
  const after=[a,n,b,c],p=planManualPlusPlacement({existing,after,created:n,side:"left"});
  assert.equal(p.move,null);assert.equal(verifyManualPlusPlacement(p,after),true);
  const empty=[{unit:a,side:"right"},{unit:c,side:"right"}];
  const q=planManualPlusPlacement({existing:empty,after:[a,n,c],created:n,side:"left"});
  assert.equal(q.move,null);assert.equal(verifyManualPlusPlacement(q,[a,n,c]),true);
});
test("plus insertion plans preserve all existing order for both sides and every insertion gap",()=>{
  for(const count of [0,1,2,17,100]){
    const original=Array.from({length:count},()=>({}));
    const existing=original.map((unit,i)=>({unit,side:i%3===0?"left":"right"}));
    const n={};
    for(const side of ["left","right"])for(let gap=0;gap<=count;gap++){
      const after=[...original.slice(0,gap),n,...original.slice(gap)];
      const p=planManualPlusPlacement({existing,after,created:n,side});
      assert.equal(p.status,"planned");
      let result=after;
      if(p.move){
        const index=original.indexOf(p.move.native)+(p.move.before?0:1);
        assert.ok(index>=0);
        result=[...original.slice(0,index),n,...original.slice(index)];
        assert.equal(verifyManualPlusPlacement(p,after),false);
      }
      assert.equal(verifyManualPlusPlacement(p,result),true);
      const filtered=result.filter(x=>x===n||existing.some(e=>e.unit===x&&e.side===side));
      assert.equal(side==="left"?filtered[0]:filtered.at(-1),n);
      assert.ok(result.filter(x=>x!==n).every((x,i)=>x===original[i]));
    }
  }
});
test("stale, duplicate, unknown or concurrent native units reject rather than relocate another tab",()=>{
  const [a,b,n,x]=Array.from({length:4},()=>({}));
  const existing=[{unit:a,side:"left"},{unit:b,side:"right"}];
  const args={existing,after:[a,n,b],created:n,side:"left"};
  for(const change of [{after:[a,b]},{after:[a,n,b,x]},{after:[b,n,a]},{after:[a,n,n]},{after:[a,n,,]},{created:a},
      {existing:[existing[0],existing[0]]},{existing:[existing[0],{unit:b,side:"unknown"}]},{side:"unknown"}]){
    assert.equal(planManualPlusPlacement({...args,...change}).status,"rejected");
  }
  const p=planManualPlusPlacement(args);
  for(const after of [[a,n,b],[n,b,a],[n,a,x],[n,a,b,x],[n,a,a],[n,a,,]])assert.equal(verifyManualPlusPlacement(p,after),false);
});

const ordinary=side=>{const unit={};return {unit,side,members:[unit],eligible:true};};
const group=side=>({unit:{},side,members:[{},{}],eligible:true});
const drop=(units,source,side,inner=null,outer=null,current=units)=>planManualDropPlacement({captured:units,current,source:source.unit,target:{side,inner,outer}});
const commitMove=(units,p)=>{
  if(!p.move)return units.slice();
  const moving=units.find(x=>x.unit===p.source),rest=units.filter(x=>x.unit!==p.source);
  const index=rest.findIndex(x=>x.unit===p.move.native)+(p.move.before?0:1);
  return [...rest.slice(0,index),moving,...rest.slice(index)];
};
const commitSide=(units,p)=>units.map(x=>x.unit===p.source?{...x,side:p.side}:x);
test("interleaving permits same-side no-op and cross-side metadata-only moves",()=>{
  const a=ordinary("left"),b=ordinary("right"),c=ordinary("left"),d=ordinary("right"),units=[a,b,c,d];
  const same=drop(units,a,"left",c.unit,null);
  assert.equal(same.move,null);assert.equal(same.sideChanged,false);
  assert.equal(verifyManualDropPlacement(same,units,"settled"),true);
  const cross=drop(units,c,"right",b.unit,d.unit);
  assert.equal(cross.move,null);assert.equal(cross.sideChanged,true);
  assert.equal(verifyManualDropPlacement(cross,units),true);
  assert.equal(verifyManualDropPlacement(cross,units,"settled"),false);
  assert.equal(verifyManualDropPlacement(cross,commitSide(units,cross),"settled"),true);
});
test("sole source and empty destination require no native move",()=>{
  const a=ordinary("left");
  for(const side of ["left","right"]){
    const p=drop([a],a,side);
    assert.equal(p.status,"planned");assert.equal(p.move,null);assert.equal(p.sideChanged,side==="right");
    assert.equal(verifyManualDropPlacement(p,commitSide([a],p),"settled"),true);
  }
});
test("Split source and target stay atomic, member replacement or reorder rejects",()=>{
  const a=group("left"),b=group("right"),c=ordinary("right"),units=[a,b,c];
  const p=drop(units,a,"right",c.unit,null);
  assert.equal(p.move.native,c.unit);assert.equal(p.move.before,false);
  const moved=commitMove(units,p);
  assert.equal(verifyManualDropPlacement(p,moved),true);
  assert.equal(verifyManualDropPlacement(p,commitSide(moved,p),"settled"),true);
  for(const members of [[...a.members].reverse(),[a.members[0],{}],[a.members[0]]])
    assert.equal(verifyManualDropPlacement(p,moved.map(x=>x===a?{...x,members}:x)),false);
  const q=drop(units,c,"left",a.unit,null);
  assert.equal(q.move.native,a.unit);assert.equal(q.move.before,true);
  assert.equal(verifyManualDropPlacement(q,commitMove(units,q)),true);
});
test("stale side, membership, order, unsupported role and ambiguous gaps reject",()=>{
  const a=ordinary("left"),b=ordinary("right"),c=group("right"),units=[a,b,c];
  for(const current of [[a,{...b,side:"left"},c],[a,b,{...c,members:[{},{}]}],[b,a,c],
    [a,b,c,ordinary("left")],[a,b,{...c,eligible:false}],[a,b,{...c,members:[a.unit,{}]}]]){
    assert.equal(drop(units,a,"right",b.unit,c.unit,current).status,"rejected");
  }
  for(const [inner,outer] of [[null,c.unit],[b.unit,null],[a.unit,c.unit],[{},null],[undefined,b.unit]])
    assert.equal(planManualDropPlacement({captured:units,current:units,source:a.unit,target:{side:"right",inner,outer}}).status,"rejected");
  const p=drop(units,a,"right",c.unit,null);
  assert.equal(verifyManualDropPlacement(p,units),false);
  const moved=commitMove(units,p);
  assert.equal(verifyManualDropPlacement(p,moved.map(x=>x===b?{...x,side:"left"}:x)),false);
  assert.equal(verifyManualDropPlacement(p,[c,b,a]),false);
});
test("every small side mask, source and gap needs at most one move and preserves every non-source unit",()=>{
  for(let n=1;n<=6;n++)for(let mask=0;mask<2**n;mask++){
    const units=Array.from({length:n},(_,i)=>i%3===0?group(mask&(1<<i)?"left":"right"):ordinary(mask&(1<<i)?"left":"right"));
    for(const source of units)for(const side of ["left","right"]){
      const sequence=units.filter(x=>x!==source&&x.side===side).map(x=>x.unit);
      if(side==="left")sequence.reverse();
      for(let gap=0;gap<=sequence.length;gap++){
        const p=drop(units,source,side,sequence[gap-1]??null,sequence[gap]??null);
        assert.equal(p.status,"planned");assert.equal(p.move===null,verifyManualDropPlacement(p,units));
        const moved=commitMove(units,p),settled=commitSide(moved,p);
        assert.equal(verifyManualDropPlacement(p,moved),true);
        assert.equal(verifyManualDropPlacement(p,settled,"settled"),true);
        const expected=[...sequence.slice(0,gap),source.unit,...sequence.slice(gap)];
        const actual=settled.filter(x=>x.side===side).map(x=>x.unit);
        if(side==="left")actual.reverse();
        assert.equal(actual.length,expected.length);assert.ok(actual.every((x,i)=>x===expected[i]));
        const rest=units.filter(y=>y!==source);
        assert.ok(moved.filter(x=>x!==source).every((x,i)=>x===rest[i]));
      }
    }
  }
});
