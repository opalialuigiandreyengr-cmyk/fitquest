// Weight logging, the trend chart and typo checks. Seeds history in the Firestore emulator.
// Start `npm run dev:local` first, then: node tests/e2e/weight.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const {chromium}=require("playwright-core");const S=require("node:path").join(__dirname,"shots");require("node:fs").mkdirSync(S,{recursive:true});const B=process.env.BASE_URL||"http://localhost:3000";
const ok=(n,c)=>{console.log(c?"PASS":"FAIL",n);if(!c)process.exitCode=1};const fmt=d=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Manila"}).format(d);const today=fmt(new Date());const ago=n=>fmt(new Date(Date.now()-n*864e5));
const FS="http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/";const H={authorization:"Bearer owner","content-type":"application/json"};
(async()=>{const b=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:"chrome"});const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true});ctx.setDefaultTimeout(12000);
const p=await ctx.newPage();const errs=[];p.on("console",m=>m.type()==="error"&&errs.push(m.text()));p.on("pageerror",e=>errs.push("PE "+e.message));let tok;p.on("request",r=>{const a=r.headers().authorization;if(a&&r.url().includes("/api/"))tok=a});
try{await p.goto(B,{timeout:40000});const [pop]=await Promise.all([p.waitForEvent("popup"),p.getByRole("button",{name:"Continue with Google"}).click()]);await pop.waitForLoadState("load");for(let i=0;i<8&&!(await pop.locator("#email-input").isVisible());i++){await pop.getByText("Add new account").click({timeout:3000}).catch(()=>{});await pop.waitForTimeout(700)}
await pop.locator("#email-input").fill("weight-"+Date.now()+"@example.com");await pop.locator("#sign-in").click();await p.waitForURL("**/awaken");
const api=(path,method,data)=>p.request.fetch(B+path,{method,headers:{authorization:tok},data});
await api("/api/hero","PUT",{heroName:"Ryu Test",path:"ranger",birthDate:"1995-06-15",sex:"male",heightCm:170,weightKg:90,goalWeightKg:84,activity:"light",experience:"new",equipment:[],trainingDays:["mon"],sessionMinutes:30,injuries:"",diet:"none",allergies:"",sleepTime:"23:00",wakeTime:"06:30",healthFlags:[]});
await p.waitForURL("**/quests");const tab=n=>p.getByRole("navigation").getByRole("link",{name:n,exact:true}).click();
await tab("Progress");await p.getByText("Your first weigh-in is saved").waitFor();ok("one weigh-in explains itself",true);
await tab("Log");const input=p.getByLabel("Weight in kg");await p.getByRole("button",{name:"Lower by 0.1 kg"}).click();await p.getByRole("button",{name:"Lower by 0.1 kg"}).click();ok("minus button steps 0.1",await input.inputValue()==="89.8");
await p.getByRole("button",{name:"Update today's weight"}).click();await p.getByText("Saved 89.8 kg").waitFor();await tab("Progress");await p.getByText("89.8 kg",{exact:false}).first().waitFor();ok("day-one correction doesn't count as progress",await p.getByText("since you started").count()===0);
const uid=JSON.parse(Buffer.from(tok.split(".")[1],"base64url")).user_id;
await fetch(FS+"users/"+uid+"?updateMask.fieldPaths=startedOn&updateMask.fieldPaths=startWeightKg",{method:"PATCH",headers:H,body:JSON.stringify({fields:{startedOn:{stringValue:ago(40)},startWeightKg:{doubleValue:90}}})});
for(let i=40;i>=1;i--)if(i%7!==3)await fetch(FS+"users/"+uid+"/weights/"+ago(i),{method:"PATCH",headers:H,body:JSON.stringify({fields:{kg:{doubleValue:Math.round((90-(40-i)*.08+Math.sin(i*2.1)*.5)*10)/10}}})});
await tab("Log");await input.fill("50");await p.getByRole("button",{name:"Update today's weight"}).click();await p.getByText("less than last time").waitFor();ok("likely typo asks first",true);
await input.fill("86,5");await p.getByRole("button",{name:"Update today's weight"}).click();await p.getByText("Saved 86.5 kg").waitFor();ok("decimal comma accepted",true);
await input.fill("abc");await p.getByRole("button",{name:"Update today's weight"}).click();await p.getByText("Enter a weight from 35").waitFor();ok("nonsense refused",true);await input.fill("86.5");
await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(700);await p.screenshot({path:S+"/k-log.png",fullPage:true});
await tab("Progress");await p.getByText("3.5 kg down since you started").waitFor();ok("progress moves",true);const fig=p.locator("figure svg");await fig.waitFor();await p.waitForTimeout(700);await p.screenshot({path:S+"/k-prog.png",fullPage:true});
const before=await p.locator("figure [role=status]").innerText();await fig.evaluate(e=>{e.scrollIntoView({block:"center"})});await p.waitForTimeout(300);const bx=await fig.boundingBox();await p.mouse.move(bx.x+bx.width*.5,bx.y+80);const mid=await p.locator("figure [role=status]").innerText();await fig.focus();await p.keyboard.press("ArrowLeft");const key=await p.locator("figure [role=status]").innerText();ok("touch and keyboard read other days",before!==mid&&mid!==key);
await p.getByRole("button",{name:"90 days"}).click();await p.getByText("Goal 84 kg").waitFor();await p.waitForTimeout(300);await p.locator("section",{has:p.getByRole("heading",{name:"Weight trend"})}).screenshot({path:S+"/k-90.png"});ok("goal line joins when close",true);
await p.getByText("All weigh-ins").click();ok("table lists every weigh-in",await p.locator("tbody tr").count()>30);
const s=[(await api("/api/weight","POST",{day:today,kg:20})).status(),(await api("/api/weight","POST",{day:"2026-01-01",kg:80})).status(),(await p.request.post(B+"/api/weight",{data:{day:today,kg:80}})).status()];ok("server refuses bad, old and signed-out saves",s.join()==="400,409,401");
ok("no sideways scroll",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}catch(e){ok("flow: "+e.message.slice(0,400),false);await p.screenshot({path:S+"/kfail.png",fullPage:true})}console.log("console errors:",errs);await b.close()})()
