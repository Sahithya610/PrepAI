const puppeteer = require("puppeteer-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await puppeteer.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  try {
    for (const width of [1366, 375]) {
      const p = await browser.newPage();
      await p.setViewport({ width, height: 850 });
      p.setDefaultTimeout(10000);
      let calls = [],
        session,
        q,
        fail = true;
      await p.setRequestInterception(true);
      p.on("pageerror", console.error);
      p.on("request", async (req) => {
        const url = new URL(req.url());
        if (url.origin === "http://localhost:3000") return req.continue();
        if (url.origin !== "http://localhost:8000") return req.abort();
        let result = {},
          status = 200;
        let path = req.method() + " " + url.pathname;
        const user = {
          id: "u" + width,
          email: "test@example.com",
          username: "Taylor",
        };
        if (req.method() !== "OPTIONS") {
          calls.push(path);
          const body = req.postData();
          if (!url.pathname.startsWith("/auth/"))
            assert.equal(req.headers().authorization, "Bearer test");
          switch (path) {
            case "POST /auth/register":
              result = user;
              break;
            case "POST /auth/login":
              assert.equal(
                new URLSearchParams(body).get("username"),
                "test@example.com",
              );
              result = { access_token: "test" };
              break;
            case "GET /users/me":
              result = user;
              break;
            case "POST /sessions/":
              session = result = {
                ...JSON.parse(body),
                id: "s",
                created_at: new Date(),
              };
              break;
            case "GET /sessions/":
              result = session ? [session] : [];
              break;
            case "GET /sessions/s":
              result = session;
              break;
            case "POST /sessions/s/questions":
              q = result = { ...JSON.parse(body), id: "q", session_id: "s" };
              break;
            case "PATCH /sessions/q/answer":
              q = result = { ...q, ...JSON.parse(body) };
              break;
            case "POST /sessions/q/feedback":
              if (fail) {
                fail = false;
                status = 502;
                result = { detail: "Try again" };
              } else result = { ...q, score: 8, ai_feedback: "Test review" };
              break;
            default:
              throw Error(path);
          }
        }
        return req.respond({
          status,
          headers: {
            "access-control-allow-origin": "http://localhost:3000",
            "access-control-allow-methods": "GET, POST, PATCH, DELETE",
            "access-control-allow-headers": "authorization, content-type",
            "content-type": "application/json",
          },
          body: JSON.stringify(result),
        });
      });
      async function click(s) {
        await p.waitForSelector(s);
        await p.click(s);
      }
      async function check(name, s) {
        await p.waitForSelector(s);
        await p.evaluate(() => document.fonts.ready);
        const overflow = await p.evaluate(() =>
          [...document.querySelectorAll("input,textarea,button,a,.sheet,h1")]
            .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
            .map((e) => e.outerHTML.slice(0, 120)),
        );
        assert.deepEqual(overflow, []);
        console.log(name, "passed");
      }
      try {
        await p.goto("http://localhost:3000");
        await p.waitForSelector("#sample");
        await p.type("#sample", "I would inspect the query plan.");
        await click(".deck a");
        await check("register", "input[name=username]");
        await p.type("[name=username]", "Taylor");
        await p.type("[name=email]", "test@example.com");
        await p.type("[name=password]", "testing123");
        await click("form button");
        await check("create", "[name=title]");
        await click("form button");
        await check("practice", ".editor textarea");
        assert.equal(
          await p.$eval(".editor textarea", (el) => el.value),
          "I would inspect the query plan.",
        );
        await click(".editor button");
        await p.waitForSelector("[role=alert]");
        await click(".editor button");
        await check("result", ".grade");
        assert.equal(calls.filter((x) => x.endsWith("/questions")).length, 1);
        await click('a[href="/dashboard"]');
        await check("dashboard", ".entry");
        await click('a[href="/history"]');
        await check("history", "details");
        await click(".account button");
        await click('a[href="/login"]');
        await p.waitForSelector("input[name=email]");
        await p.type("[name=email]", "test@example.com");
        await p.type("[name=password]", "testing123");
        await click("form button");
        await p.waitForSelector(".entry");
        console.log(width, "passed");
      } catch (e) {
        console.log(
          p.url(),
          calls,
          await p.evaluate(() => document.body.innerText),
        );
        throw e;
      }
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
