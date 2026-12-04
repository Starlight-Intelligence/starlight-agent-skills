/** Reproducible browser checks for the Starlight arena conversation. */
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export async function verifyArena({ page, args = {} }) {
  const base = args.base || "https://starlight-skill-passport.vercel.app/arena/";
  const scenario = args.scenario || "local";
  const result = {scenario, base, checks: [], notes: []};
  const bad = message => { throw new Error(message); };
  const ok = (pred, label) => { if (!pred) bad(label); result.checks.push(label); };
  const resultText = () => page.locator("#thread").innerText();
  const net = [], allCalls = [], browserErrors = [];
  page.on("pageerror", e => browserErrors.push(String(e.message).slice(0,300)));
  page.on("request", r => {
    const d = r.postData() || "";
    allCalls.push({url:r.url(),method:r.method(),payload:d});
    if (r.url().includes("/api/arena-coach")) net.push({method:r.method(),payload:d,url:r.url()});
  });
  async function send(text) {
    const before = await page.locator("#thread [data-role=assistant]").count();
    await page.locator("#message").fill(text);
    await page.locator("#send").click();
    await page.waitForFunction(before => [...document.querySelectorAll("#thread [data-role=assistant]")].filter(x=>x.querySelector(".reply")?.textContent.trim()).length > before, before, {timeout:42000});
  }
  try {
    await page.setViewportSize({width:375,height:812});
    await page.goto(base,{waitUntil:"networkidle",timeout:18000});
    await page.locator("#message").waitFor({timeout:8000});
    await page.waitForFunction(()=>!!document.querySelector("#send"),null,{timeout:5000});
    ok((await page.locator("#message").boundingBox()).y < 812, "composer visible on first mobile screen");
    ok(await page.locator("input[type=radio]:visible").count() === 0,"no predefined answer selection in opening flow");
    ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"mobile width fits");
    ok(net.length === 0, "no generation before user sends");
    if (scenario === "cloud") {
      const ask = "I need to pilot a repair subscription for Utrecht ceramics studios. The founder can make only two kiln visits per week. Which evidence should decide whether to launch?";
      await send(ask);
      const cloud = page.locator("#thread [data-provider=cloud]");
      await cloud.last().waitFor({timeout:12000});
      const answer = await cloud.last().innerText();
      result.cloudExcerpt = answer.slice(0,900);
      result.cloudComponents = await cloud.last().locator("[data-card]").evaluateAll(xs=>xs.map(x=>x.dataset.card));
      const envelope = net.length ? JSON.parse(net[0].payload):null;
      ok(net.length === 1 && envelope?.consent===true && envelope.message===ask, "one explicitly consented message submitted");
      ok(/kiln|ceramic|studio|visit|two|2\b/i.test(answer) && answer.trim().length > 80,"hosted reply addresses a distinguishing constraint");
      ok(result.cloudComponents.length > 0,"hosted inference produced renderable typed card");
    } else if (scenario === "fallback") {
      await page.route("**/api/arena-coach", route=>route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"unavailable"})}));
      await send("I want to rent rehearsal space to student jazz trios.");
      ok(await page.locator("#thread [data-provider=fallback]").count()>0,"provider failure visibly falls back");
      ok(net.length===1,"failed model call makes no unapproved retries");
    } else {
      await page.locator("#mode-toggle").click();
      const goal="I want to sell a repair subscription to Utrecht ceramics studios";
      const n=allCalls.length;
      await page.locator("#message").fill(goal);
      ok(allCalls.length === n, "drafting stays on device");
      await send(goal);
      ok(await page.locator("#thread [data-role=user]").count()===1 && (await resultText()).includes(goal),"original authored goal retained");
      await send("Price €90 per order, variable cost €30 per order, setup €120, 8 orders, and budget €500");
      const economics = page.locator("#thread [data-card=economics]").last();
      await economics.waitFor({timeout:3000});
      ok(/360/.test(await economics.innerText()),"economics derived from 8 original orders");
      await send("Change the price to €110 per order");
      const econRevised=page.locator("#thread [data-card=economics]").last();
      ok(/520/.test(await econRevised.innerText()),"free-text correction recalculates forecast to 520");
      ok((await page.locator("#thread [data-card=revision]").count())>0,"revision comparison shown");
      const edit=econRevised.locator("summary").filter({hasText:"Edit assumptions"}); await edit.click();
      const editAmount=econRevised.locator("[data-assumption=priceCents]");
      await editAmount.fill("115"); await econRevised.getByRole("button",{name:"Update calculation"}).click();
      ok(/560/.test(await page.locator("#thread [data-card=economics]").last().innerText()),"editable calculated component updates forecast to 560");
      await send("Test whether studios renew; measure: renewals; threshold: 3 studios");
      ok(await page.locator("#thread [data-card=experiment]").count()>0,"proposed experiment generates evidence UI");
      await send("Show my pilot brief");
      ok(await page.locator("#thread [data-card=brief]").count()>0,"brief generated in response to request");
      await send("My draft is <b id='rendered-raw-by-coach'>literal markup</b>");
      ok(await page.locator("#rendered-raw-by-coach").count() === 0,"free-text markup rendered as text");
      ok(net.length===0 && allCalls.every(r=>!r.payload.includes("Utrecht ceramics")), "local coaching made no network request carrying user messages");
      await page.route("**/api/arena-coach",route=>route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"unavailable"})}));
      await page.locator("#mode-toggle").click();
      await send("How could I validate a public volunteer event?");
      const post=JSON.parse(net[0].payload);
      ok(net.length===1 && !net[0].payload.toLowerCase().includes("ceramics") && (!post.context || Object.keys(post.context).length===0),"earlier local details remain private when sharing next turn");
      await page.locator("#mode-toggle").click();
      await page.locator("#session-tools summary").click();
      ok(await page.locator("#export-chat").isVisible() && await page.locator("#export-brief").isVisible(),"portable outputs accessible");
      const dl = page.waitForEvent("download",{timeout:6000}); await page.locator("#export-chat").click(); const download=await dl;
      ok(download.suggestedFilename().endsWith(".json"),"session exports as JSON");
      page.on("dialog", d=>d.accept());
      if (!(await page.locator("#clear-chat").isVisible())) await page.locator("#session-tools summary").click();
      await page.locator("#clear-chat").click();
      const confirm = page.locator('dialog[open] button').filter({hasText:/confirm|clear|erase|delete/i});
      if(await confirm.count()) await confirm.last().click();
      ok(await page.locator("#thread [data-role=user]").count()===0,"clear removes previous authored turns");
      await send("I have €400.");
      const question=(await page.locator("#thread [data-role=assistant] .reply").last().innerText()).toLowerCase();
      ok(question.includes("?") && (question.includes("budget") || question.includes("amount") || question.includes("figures")), "unlabeled money prompts clarification");
      await page.setViewportSize({width:1440,height:960});
      ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"desktop width fits");
      if (args.preflight) { ok(browserErrors.length===0,"no uncaught browser errors"); return {...result,status:"passed"}; }
      await page.goto(new URL("classic/",base).href,{waitUntil:"networkidle"});
      ok(await page.getByRole("button",{name:/Enter dungeon/i}).isVisible(),"classic archive still playable");
    }
    ok(browserErrors.length===0,"no uncaught browser errors");
    return {...result,status:"passed"};
  } catch(e) {
    return {...result,status:"failed",reason:String(e.message||e).slice(0,900),visible:await page.locator("body").innerText({timeout:1000}).catch(()=>""),calls:net.map(x=>({method:x.method,url:x.url})),browserErrors};
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [base, scenario = "local"] = process.argv.slice(2);
  if (!base || !["local","cloud","fallback"].includes(scenario)) throw Error("Usage: node conversation-browser.mjs http://127.0.0.1:8000/arena/ local|cloud|fallback");
  const {chromium}=await import("playwright");
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:["--no-sandbox"],...(process.env.BROWSER_PROXY?{proxy:{server:process.env.BROWSER_PROXY}}:{})});
  try {
    const page=await browser.newPage({acceptDownloads:true,ignoreHTTPSErrors:!!process.env.BROWSER_PROXY,reducedMotion:"reduce"});
    const result=await verifyArena({page,args:{base,scenario}});console.log(JSON.stringify(result,null,2));if(result.status!=="passed")process.exitCode=1;
  } finally {await browser.close();}
}
