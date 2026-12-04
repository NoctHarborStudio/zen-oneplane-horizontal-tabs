import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const base=read("src/styles/base.css.part"),prefs=JSON.parse(read("preferences.json"));
const contour=read("src/styles/contour.css.part");
test("one code-owned Glass palette and no material preference gates",()=>{
 const roles={"top-plane":["tint","opacity","blur"],address:["tint","opacity","blur","radius","border"],"home-search":["tint","opacity","blur","radius","border"],hub:["tint","opacity","blur","radius","border","shadow"],downloads:["tint","opacity","blur","radius","border","shadow"],library:["tint","opacity","blur","radius","border","shadow"]};
 const defaults={tint:"light-dark(#f4f5f9, #15171e)",opacity:"30%",blur:"12px",radius:"12px",border:"12%",shadow:"20%"};
 const tokenName=key=>["border","shadow"].includes(key)?key+"-strength":key;
 for(const [key,value] of Object.entries(defaults))assert.ok(base.includes("--nocturne-glass-"+tokenName(key)+": "+value+";"),key);
 for(const [role,keys] of Object.entries(roles))for(const key of keys){
  const topLocal=role==="top-plane"&&["opacity","blur"].includes(key);
  const suffix=tokenName(key),token="--nocturne-"+(topLocal?"surface":role)+"-"+suffix;
  assert.ok((topLocal?contour:base).includes(token+": var(--nocturne-glass-"+suffix+");"),role+"."+key);
 }
 assert.ok(!prefs.some(p=>p.property?.startsWith("zen.nocturne.material.")));
 assert.ok(!read("chrome.css").includes("zen.nocturne.material."));
 assert.ok(!read("layout.uc.mjs").includes("zen.nocturne.material."));
 assert.ok(read("src/layout/surface.js.part").includes('surface.setAttribute("data-op-material-flat","");'));
});
test("download wave final geometry uses the selected radius including zero",()=>{
 const source=read("downloads-indicator.uc.mjs");
 const part=source.slice(source.indexOf("function wavePath("),source.indexOf("function updateOverlayMask("));
 const geometry=new Function("r","radius","width","height",`const clamp=(v,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),v));${part}return panelGeometry(r,width,height,40,60,radius);`);
 for(const radius of [0,4,8,12,16,20])for(const hosted of [false,true]){
  const g=geometry({hosted,side:"right",edge:40,x:60,y:80},radius,430,160);
  assert.equal(g.radius,radius);
  assert.equal(g.full,"inset(0px 0px 0px 0px round "+radius+"px)");
  assert.equal(g.frames.length,11);
  assert.ok(!g.frames.at(-1).clipPath.includes("NaN"));
 }
 assert.ok(source.includes("getComputedStyle(dock).borderTopLeftRadius"));
 assert.ok(source.includes("round ${g.radius}px"));
 assert.ok(read("src/toolbar/address-controller.js.part").includes("Number.isFinite(configuredRadius)?Math.max(0,configuredRadius):12"));
});
