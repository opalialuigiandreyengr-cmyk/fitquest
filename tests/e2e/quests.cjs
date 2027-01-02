// Quests, XP, level-up, undo and cheating attempts.
// Start `npm run dev:local` first, then: node tests/e2e/quests.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const {chromium}=require("playwright-core");const S=require("node:path").join(__dirname,"shots");require("node:fs").mkdirSync(S,{recursive:true});const B=process.env.BASE_URL||"http://localhost:3000";
const ok=(n,c)=>{console.log(c?"PASS":"FAIL",n);if(!c)process.exitCode=1};
const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Manila"}).format(new Date());
(async()=>{const b=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:"chrome"});const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1.5});ctx.setDefaultTimeout(12000);
const p=await ctx.newPage();const errs=[];p.on("console",m=>m.type()==="error"&&errs.push(m.text()));p.on("pageerror",e=>errs.push("PE "+e.message));
let tok;p.on("request",r=>{const a=r.headers().authorization;if(a&&r.url().includes("/api/"))tok=a});
try{
await p.goto(B,{timeout:40000});await p.getByText("A new quest is available").waitFor();await p.waitForTimeout(900);await p.screenshot({path:S+"/q0.png"});const [pop]=await Promise.all([p.waitForEvent("popup"),p.getByRole("button",{name:"Continue with Google"}).click()]);
await pop.waitForLoadState("load");for(let i=0;i<8&&!(await pop.locator("#email-input").isVisible());i++){await pop.getByText("Add new account").click({timeout:3000}).catch(()=>{});await pop.waitForTimeout(700)}await pop.locator("#email-input").fill("quest-"+Date.now()+"@example.com");await pop.locator("#sign-in").click();await p.waitForURL("**/awaken");
const api=(path,method,data)=>p.request.fetch(B+path,{method,headers:{authorization:tok},data});
ok("quest before hero refused",(await api("/api/quests","POST",{day:today,id:"water",done:true})).status()===409);
const r=await api("/api/hero","PUT",{heroName:"Ryu Test",path:"sentinel",birthDate:"1995-06-15",sex:"male",heightCm:170,weightKg:90,goalWeightKg:70,activity:"light",experience:"new",equipment:[],trainingDays:["mon","tue","wed","thu","fri","sat","sun"],sessionMinutes:30,injuries:"",diet:"none",allergies:"",sleepTime:"23:00",wakeTime:"06:30",healthFlags:[]});
ok("hero created",r.ok());await p.waitForURL("**/quests");await p.getByText("0 of 5 cleared").waitFor();await p.waitForTimeout(500);await p.screenshot({path:S+"/q1.png",fullPage:true});
const box=n=>p.getByRole("checkbox",{name:n});const tap=n=>p.locator("label.quest",{hasText:n}).click();
await tap("Full-body");await p.getByText("40 / 100 XP").waitFor();ok("workout gives 40 XP",true);
await tap("Full-body");await p.getByText("0 / 100 XP",{exact:true}).waitFor();ok("undo removes it",!(await box(/Full-body/).isChecked()));
const rs=await Promise.all(Array.from({length:6},()=>api("/api/quests","POST",{day:today,id:"train",done:true})));
await p.getByText("40 / 100 XP").waitFor();ok("6 simultaneous requests pay once",rs.every(x=>x.ok()));
ok("yesterday refused",(await api("/api/quests","POST",{day:"2026-12-31",id:"water",done:true})).status()===409);
ok("fake quest refused",(await api("/api/quests","POST",{day:today,id:"hack",done:true})).status()===400);
await tap("steps");await p.getByText("65 / 100 XP").waitFor();await tap("protein");await p.getByText("85 / 100 XP").waitFor();await tap("water");
await p.getByRole("heading",{name:"Level up!"}).waitFor();await p.waitForTimeout(600);await p.screenshot({path:S+"/q2.png"});ok("level-up window appears",true);
await p.getByRole("button",{name:"Keep going"}).click();await p.getByText("level 2").waitFor();
await tap("Sleep");await p.getByText("40 / 150 XP").waitFor();await p.getByText("All clear!").waitFor();ok("bonus paid: 140 XP, 40 gold",await p.getByRole("link",{name:/^40 gold\b/}).count()===1);
await p.waitForTimeout(400);await p.screenshot({path:S+"/q3.png",fullPage:true});
await p.goto(B+"/hero/edit");await p.getByLabel("Hero name").waitFor();await p.waitForTimeout(600);await p.screenshot({path:S+"/q4.png",fullPage:true});await p.goto(B+"/quests");await p.getByText("5 of 5 cleared").waitFor();ok("saved after reload",true);
await p.route("**/api/quests",r=>r.abort());await tap("water");await p.getByText("You're offline. 1 entry",{exact:false}).waitFor();ok("offline tap is kept and waits",!(await box(/water/).isChecked()));
ok("no sideways scroll",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}catch(e){ok("flow: "+e.message.slice(0,500),false);await p.screenshot({path:S+"/qfail.png",fullPage:true})}
console.log("console errors:",errs);
await b.close()})()
