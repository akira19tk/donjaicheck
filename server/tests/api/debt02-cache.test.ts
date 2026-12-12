/** DEBT-02 (NFR-04): index.html is revalidated after every deploy; hashed assets may be cached. */
import { beforeAll, describe, expect, it } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import request from "supertest";
import { createApp } from "../../src/app";

let dir: string;
beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "dj-dist-"));
  fs.mkdirSync(path.join(dir, "assets"));
  fs.writeFileSync(path.join(dir, "index.html"), "<html><body>app</body></html>");
  fs.writeFileSync(path.join(dir, "assets", "index-abc123.js"), "console.log(1)");
});

describe("DEBT-02 client caching", () => {
  it("TEST-DEBT-02 serves index.html with Cache-Control: no-cache at / and on SPA routes", async () => {
    const app = createApp({ clientDist: dir });
    for (const p of ["/", "/index.html", "/owner/surveys/3/summary"]) {
      const res = await request(app).get(p);
      expect(res.status, p).toBe(200);
      expect(res.text).toContain("app");
      expect(res.headers["cache-control"], p).toBe("no-cache");
    }
  });

  it("TEST-DEBT-02 hashed assets are cached for a year as immutable", async () => {
    const res = await request(createApp({ clientDist: dir })).get("/assets/index-abc123.js");
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
  });
});
