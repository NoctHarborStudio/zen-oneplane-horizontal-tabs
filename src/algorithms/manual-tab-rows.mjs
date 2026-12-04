// ML1a: pure candidate, intentionally not in the runtime build plan yet.
// Unit indices reference a single native-order snapshot (a Split is one unit).
// Plus tokens are controls, never native units. Regions describe visual order.
export function planManualTabRows({widths,sides,leftCapacity,rightCapacity,plusWidth,gap=3}) {
  const validWidth=w=>Number.isFinite(w)&&w>0;
  if(!Array.isArray(widths)||!Array.isArray(sides)||widths.length!==sides.length||
     !Array.from(widths).every(validWidth)||!Array.from(sides).every(s=>s==="left"||s==="right")||
     !validWidth(plusWidth)||![leftCapacity,rightCapacity,gap].every(v=>Number.isFinite(v)&&v>=0))
    throw new TypeError("Invalid manual slot geometry or side assignment");
  const left=[],right=[];
  for(let i=0;i<sides.length;i++)(sides[i]==="left"?left:right).push(i);
  left.reverse(); // native order is left-to-right; logical order is center-out
  const allocate=(indices,side,capacity)=>{
    const sequence=[...indices,"plus-"+side];
    let used=0,cut=0;
    for(const slot of sequence){
      const next=used+(cut?gap:0)+(typeof slot==="number"?widths[slot]:plusWidth);
      if(next>capacity)break;
      used=next;cut++;
    }
    const top=sequence.slice(0,cut),bottom=sequence.slice(cut);
    if(side==="left"){top.reverse();bottom.reverse();}
    return {top,bottom};
  };
  const l=allocate(left,"left",leftCapacity),r=allocate(right,"right",rightCapacity);
  const regions=[{id:"top-left",side:"left",slots:l.top},{id:"top-right",side:"right",slots:r.top}];
  if(l.bottom.length&&r.bottom.length){
    regions.push({id:"bottom-left",side:"left",slots:l.bottom},{id:"bottom-right",side:"right",slots:r.bottom});
  }else if(l.bottom.length||r.bottom.length){
    regions.push({id:"bottom",side:l.bottom.length?"left":"right",slots:l.bottom.length?l.bottom:r.bottom});
  }
  return {mode:"manual",sides:sides.slice(),regions,hasSecondRow:regions.length>2};
}

// Shared center-out gap translation for a new or existing native unit.
function manualSideGap(order,unit,side,sequence,gap){
  const logical=[...sequence.slice(0,gap),unit,...sequence.slice(gap)];
  const expected=side==="left"?logical.reverse():logical;
  const allowed=new Set(expected),actual=order.filter(x=>allowed.has(x));
  const already=actual.length===expected.length&&actual.every((x,i)=>x===expected[i]);
  const inner=sequence[gap-1]??null,outer=sequence[gap]??null;
  const move=already?null:outer?{native:outer,before:side==="right"}:
    inner?{native:inner,before:side==="left"}:null;
  return {expected,move};
}

// ML3a: one already-correlated native creation, never a creation service.
// Existing units are authoritative native unit references and verified sides.
// A Split is one unit; its complete membership/role is the caller's witness.
// Capture after native creation settles. No DOM coordinate or global sort.
export function planManualPlusPlacement({existing,after,created,side}={}){
  const rejected=reason=>({status:"rejected",reason});
  if(!["left","right"].includes(side)||!created||!Array.isArray(existing)||!Array.isArray(after)||
     !Array.from(existing).every(x=>x?.unit&&["left","right"].includes(x.side)))return rejected("input");
  const original=existing.map(x=>x.unit),unique=new Set(original);
  if(unique.size!==original.length||unique.has(created)||after.length!==original.length+1||
     new Set(after).size!==after.length||!Array.from(after).every(Boolean)||!after.includes(created))return rejected("identity");
  if(!after.filter(x=>x!==created).every((x,i)=>x===original[i]))return rejected("native-order");
  const same=existing.filter(x=>x.side===side).map(x=>x.unit);
  if(side==="left")same.reverse();
  const {expected,move}=manualSideGap(after,created,side,same,same.length);
  return {status:"planned",side,created,original,expected,move};
}

// Structural proof only: no claim of side metadata commit or native sync.
// Native insertions/removals, changed pre-existing relative order, or a
// wrong outer position must not be reported as a confirmed placement.
export function verifyManualPlusPlacement(plan,after){
  if(plan?.status!=="planned"||!Array.isArray(after)||after.length!==plan.original.length+1||
     new Set(after).size!==after.length||!Array.from(after).every(Boolean)||!after.includes(plan.created))return false;
  if(!after.filter(x=>x!==plan.created).every((x,i)=>x===plan.original[i]))return false;
  const allowed=new Set(plan.expected),actual=after.filter(x=>allowed.has(x));
  return actual.length===plan.expected.length&&actual.every((x,i)=>x===plan.expected[i]);
}

// A transaction-local witness, not a native reader or second tab store.
// The caller verifies eligibility and complete ordered physical membership.
function manualUnitWitness(units){
  if(!Array.isArray(units))return null;
  const seen=new Set(),members=new Set(),groups=new Set(),snapshot=[];
  for(const x of units){
    if(!x?.unit||x.eligible!==true||!["left","right"].includes(x.side)||
       seen.has(x.unit)||!Array.isArray(x.members)||!x.members.length)return null;
    seen.add(x.unit);
    if(x.members.length===1?x.unit!==x.members[0]:x.members.includes(x.unit))return null;
    if(x.members.length>1)groups.add(x.unit);
    for(const member of x.members){
      if(!member||members.has(member))return null;
      members.add(member);
    }
    snapshot.push({unit:x.unit,side:x.side,members:x.members.slice()});
  }
  if([...groups].some(g=>members.has(g)))return null;
  return snapshot;
}
function sameManualUnit(a,b){
  return !!a&&!!b&&a.unit===b.unit&&a.members.length===b.members.length&&
    a.members.every((m,i)=>m===b.members[i]);
}

// Same-Workspace only. Exact logical neighbors exclude the moving unit;
// null marks the Home/outer edge. No empty-Workspace adoption or DOM inference.
export function planManualDropPlacement({captured,current,source,target}={}){
  const rejected=reason=>({status:"rejected",reason});
  const a=manualUnitWitness(captured),b=manualUnitWitness(current);
  if(!a||!b||!source||!target||!["left","right"].includes(target.side))return rejected("input");
  if(a.length!==b.length||!a.every((x,i)=>sameManualUnit(x,b[i])&&x.side===b[i].side))
    return rejected("stale");
  const moving=b.find(x=>x.unit===source);
  if(!moving)return rejected("source");
  const side=target.side,sequence=b.filter(x=>x.side===side&&x.unit!==source).map(x=>x.unit);
  if(side==="left")sequence.reverse();
  const gap=target.inner===null?0:sequence.indexOf(target.inner)+1;
  if((target.inner!==null&&gap===0)||target.outer!==(sequence[gap]??null))return rejected("gap");
  const {expected,move}=manualSideGap(b.map(x=>x.unit),source,side,sequence,gap);
  return {status:"planned",source,side,sideChanged:moving.side!==side,move,expected,original:b};
}

// Native order and metadata confirmation are separate postconditions.
// After metadata settlement the source's complete unit must have the new
// confirmed side; every other unit/member/side/global relative order stays.
export function verifyManualDropPlacement(plan,after,phase="native"){
  if(plan?.status!=="planned"||!["native","settled"].includes(phase))return false;
  const b=manualUnitWitness(after),a=plan.original;
  if(!b||b.length!==a.length)return false;
  const beforeByUnit=new Map(a.map(x=>[x.unit,x]));
  if(!b.every(x=>{
    const old=beforeByUnit.get(x.unit);
    return sameManualUnit(old,x)&&x.side===(phase==="settled"&&x.unit===plan.source?plan.side:old.side);
  }))return false;
  const other=a.filter(x=>x.unit!==plan.source);
  if(!b.filter(x=>x.unit!==plan.source).every((x,i)=>sameManualUnit(x,other[i])))return false;
  const allowed=new Set(plan.expected),actual=b.filter(x=>allowed.has(x.unit)).map(x=>x.unit);
  return actual.length===plan.expected.length&&actual.every((x,i)=>x===plan.expected[i]);
}
