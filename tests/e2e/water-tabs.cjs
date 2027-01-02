// Water tracking, bottom tabs and the loading screen.
// Start `npm run dev:local` first, then: node tests/e2e/water-tabs.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const {chromium}=require("playwright-core");const S=require("node:path").join(__dirname,"shots");require("node:fs").mkdirSync(S,{recursive:true});const B=process.env.BASE_URL||"http://localhost:3000";
const ok=(n,c)=>{console.log(c?"PASS":"FAIL",n);if(!c)process.exitCode=1};const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Manila"}).format(new Date());
(async()=>{const b=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:"chrome"});const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1.5});ctx.setDefaultTimeout(12000);
const p=await ctx.newPage();const errs=[];p.on("console",m=>m.type()==="error"&&errs.push(m.text()));p.on("pageerror",e=>errs.push("PE "+e.message));let tok;p.on("request",r=>{const a=r.headers().authorization;if(a&&r.url().includes("/api/"))tok=a});
try{await p.goto(B,{timeout:40000});const [pop]=await Promise.all([p.waitForEvent("popup"),p.getByRole("button",{name:"Continue with Google"}).click()]);await pop.waitForLoadState("load");for(let i=0;i<8&&!(await pop.locator("#email-input").isVisible());i++){await pop.getByText("Add new account").click({timeout:3000}).catch(()=>{});await pop.waitForTimeout(700)}
await pop.locator("#email-input").fill("water-"+Date.now()+"@example.com");await pop.locator("#sign-in").click();await p.waitForURL("**/awaken");
const api=(path,method,data)=>p.request.fetch(B+path,{method,headers:{authorization:tok},data});const add=(ml,id=crypto.randomUUID())=>api("/api/water","POST",{day:today,add:{id,ml}});
await api("/api/hero","PUT",{heroName:"Ryu Test",path:"vanguard",birthDate:"1995-06-15",sex:"male",heightCm:170,weightKg:60,goalWeightKg:58,activity:"light",experience:"new",equipment:[],trainingDays:["mon"],sessionMinutes:30,injuries:"",diet:"none",allergies:"",sleepTime:"23:00",wakeTime:"06:30",healthFlags:[]});
await p.waitForURL("**/quests");const tab=n=>p.getByRole("navigation").getByRole("link",{name:n,exact:true}).click();await tab("Log");await p.getByText("of 2,100 ml").waitFor();
const glass=p.getByRole("button",{name:/Glass/}),bottle=p.getByRole("button",{name:/Bottle/});const quest={isChecked:async()=>{await tab("Quests");const v=await p.getByRole("checkbox",{name:/Drink 2.1 L/}).isChecked();await tab("Log");await p.getByText("of 2,100 ml").waitFor();return v}};
for(let i=0;i<4;i++)await glass.click();await p.getByText("1,100 ml to go.").waitFor();await p.reload();await p.getByText("1,100 ml to go.").waitFor();ok("4 quick taps all saved",true);
await p.waitForTimeout(1200);await p.locator("section",{hasText:"Potion"}).first().count();await p.locator("section",{has:p.getByRole("heading",{name:"Water"})}).screenshot({path:S+"/w1.png"});
await p.getByRole("button",{name:/Other/}).click();await p.getByLabel("Amount in ml").fill("5000");await p.getByRole("button",{name:"Add",exact:true}).click();await p.getByText("Enter an amount from 50").waitFor();ok("silly amount refused",true);
await p.getByLabel("Amount in ml").fill("600");await p.getByRole("button",{name:"Add",exact:true}).click();await p.getByText("500 ml to go.").waitFor();ok("quest not cleared early",!(await quest.isChecked()));
await bottle.click();await p.getByText("Potion full!").waitFor();await p.getByText("15 / 100 XP").waitFor();ok("target reached: quest clears itself, +15 XP",await quest.isChecked());
await p.waitForTimeout(1200);await p.locator("section",{has:p.getByRole("heading",{name:"Water"})}).screenshot({path:S+"/w2.png"});
await p.getByRole("button",{name:/Undo last 500/}).click();await p.getByText("0 / 100 XP",{exact:true}).waitFor();ok("undo takes XP back",!(await quest.isChecked()));
const id=crypto.randomUUID();const r=await Promise.all([add(500,id),add(500,id),add(500,id)]);await p.getByText("Potion full!").waitFor();await p.waitForTimeout(500);ok("repeated request counts once",r.every(x=>x.ok())&&await p.getByText("15 / 100 XP").count()===1&&await p.getByText("2,100 ml",{exact:true}).count()>=1);
const st=[(await add(-500)).status(),(await add(1501)).status(),(await add(99.5)).status()];ok("bad amounts refused by server",st.every(s=>s===400));
await add(1500);await add(1500);const over=await add(1500);ok("stops past 6 L",over.status()===400);
await p.route("**/api/water",r=>r.abort());await p.getByText("5,100").waitFor();await glass.click();await p.getByText("You're offline. 1 entry",{exact:false}).waitFor();ok("offline drink is kept and waits",await p.getByText("5,350").count()===1);
ok("no sideways scroll",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:S+"/w3.png",fullPage:true});
await p.unroute("**/api/water");
for(const [n,u] of [["Quests","quests"],["Log","log"],["Progress","progress"],["Hero","hero"]]){await tab(n);await p.waitForURL("**/"+u);await p.waitForTimeout(700);await p.screenshot({path:S+"/t-"+u+".png"});
const cur=await p.locator('[aria-current="page"]').innerText();await p.evaluate(()=>scrollTo(0,1e6));const clear=await p.evaluate(()=>{const e=document.querySelector("nav").previousElementSibling.lastElementChild.getBoundingClientRect();return e.bottom<=document.querySelector("nav").getBoundingClientRect().top&&document.documentElement.scrollWidth<=innerWidth});ok(n+" tab: highlighted, nothing hidden behind the bar",cur.trim()===n&&clear)}
await p.goBack();await p.waitForURL("**/progress");ok("back button works",true);
await p.goto(B+"/log");await p.getByText("of 2,100 ml").waitFor();ok("opening a tab directly works",true);
await tab("Hero");await p.getByText("Edit profile").click();await p.waitForURL("**/edit");ok("no tab bar while editing",await p.getByRole("navigation").count()===0);await p.getByLabel("Cancel and go back").click();await p.waitForURL("**/hero");
await p.getByRole("link",{name:"Settings"}).waitFor();
await p.route("**/*accounts:lookup*",async r=>{await new Promise(z=>setTimeout(z,3000));r.continue()});await p.goto(B+"/hero",{waitUntil:"commit"});await p.getByText("Summoning your hero").waitFor();await p.waitForTimeout(1300);await p.screenshot({path:S+"/load.png"});
}catch(e){ok("flow: "+e.message.slice(0,400),false);await p.screenshot({path:S+"/wfail.png",fullPage:true})}console.log("console errors:",errs);await b.close()})()
