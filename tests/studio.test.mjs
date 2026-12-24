import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { validInquiry, sign } from "../api/hueman.mjs";
test("validation and scoped signing", async () => {
  assert(validInquiry({ name: "A", email: "a@b.ca", message: "Hi" }));
  assert(!validInquiry({ name: "A", email: "bad", message: "Hi" }));
  assert.deepEqual(
    await sign(
      {
        storage: {
          from: () => ({
            createSignedUrls: (paths, ttl) => ({
              data: paths.map((path) => ({ path, signedUrl: String(ttl) })),
            }),
          }),
        },
      },
      ["thumb", undefined],
    ),
    { thumb: "1800" },
  );
});
test("upgrade, authorization, codes, audit, throttling and booking conflicts", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const file = (name) => readFileSync("supabase/" + name + ".sql", "utf8");
  const scalar = async (sql) => Object.values((await db.query(sql)).rows[0])[0];
  await db.exec(
    `create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select '00000000-0000-0000-0000-000000000001'::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select current_setting('test.claims',true)::jsonb$$;
create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
create table storage.buckets(id text primary key,name text,public boolean);
grant usage on schema storage,auth to anon,authenticated;
grant select on storage.objects to anon,authenticated;
` +
      file("schema") +
      file("migration-all") +
      `
grant select on galleries,photos to anon,authenticated;
insert into auth.users values(auth.uid());
insert into galleries(owner_id,slug,access_code) values(auth.uid(),'legacy','TeSt1234');
insert into photos(gallery_id,storage_path,thumb_path) select id,'original','thumb' from galleries;
insert into storage.objects select 'photos',id||'/thumb' from galleries;` +
      file("studio") +
      file("letters") +
      file("planning") +
      file("planning") +
      file("workspaces"),
  );
  assert(
    await scalar(
      "select access_code is null and verify_gallery(id,'test1234') and not verify_gallery(id,'wrong') from galleries where slug='legacy'",
    ),
  );
  await db.exec("update galleries set access_code='replaced-code'");
  assert(
    await scalar(
      "select access_code is null and verify_gallery(id,'replaced-code') and not verify_gallery(id,'test1234') from galleries",
    ),
  );
  await db.exec("update galleries set access_code=''");
  assert(
    await scalar(
      "select access_code is null and code_hash is null and verify_gallery(id,'') from galleries",
    ),
  );
  assert.equal(await scalar("select storage_path from photos"), "original");
  assert.equal(
    await scalar("select public from storage.buckets where id='photos'"),
    false,
  );
  await db.exec(
    "insert into gallery_feedback(gallery_id,feedback) select id,'private' from galleries",
  );
  await assert.rejects(db.exec("update gallery_feedback set published=true"));
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from gallery_feedback"));
  assert.equal(await scalar("select count(*) from galleries"), 0);
  assert.equal(await scalar("select count(*) from storage.objects"), 0);
  await assert.rejects(
    db.query("select verify_gallery(gen_random_uuid(),'bad')"),
  );
  await db.exec("reset role;set role authenticated");
  assert.equal(await scalar("select count(*) from photos"), 0);
  await db.exec(
    `set test.claims='{"app_metadata":{"hueman_role":"photographer"}}'`,
  );
  await db.exec(
    "insert into studio_seats(person) values('hetu');insert into studio_tasks(title,due) values('Finish edits',current_date);insert into pages(slug,title) values('hetu','Hetu')",
  );
  await assert.rejects(
    db.exec("insert into pages(slug,title) values('urav','Uravi')"),
  );
  await assert.rejects(
    db.exec("insert into studio_seats(person) values('urav')"),
  );
  await db.exec(
    "reset role;insert into auth.users values('00000000-0000-0000-0000-000000000002');insert into studio_tasks(account,title,due) values('00000000-0000-0000-0000-000000000002','Private',current_date);set role authenticated",
  );
  assert.equal(await scalar("select count(*) from studio_tasks"), 1);
  await assert.rejects(
    db.exec(
      "update studio_tasks set account='00000000-0000-0000-0000-000000000002'",
    ),
  );
  assert.equal(await scalar("select count(*) from gallery_feedback"), 1);
  await assert.rejects(db.exec("update gallery_feedback set consent=true"));
  assert.equal(await scalar("select count(*) from photos"), 1);
  assert.equal(await scalar("select count(*) from storage.objects"), 1);
  await db.exec(
    "reset role;insert into slots values('2099-01-01');insert into inquiries(name,email,message,starts) select 'n','e','m',starts from slots;update inquiries set status='Confirmed'",
  );
  await assert.rejects(
    db.exec(
      "insert into inquiries(name,email,message,starts) select 'n','e','m',starts from slots",
    ),
  );
  await assert.rejects(db.exec("update slots set available=true"));
  assert(await scalar("select count(*)>0 from audit_events"));
  assert(await scalar("select consume('ip',1)"));
  assert(!(await scalar("select consume('ip',1)")));
  await db.close();
});

test("API withholds originals from view-only galleries and rejects unauthorized saves", async (t) => {
  const { default: handler } = await import("../api/hueman.mjs");
  process.env.VITE_SUPABASE_URL = "https://fixture.invalid";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only";
  const signed = [];
  let allow = false;
  let unlock = false;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const u = new URL(url);
    if (u.pathname.endsWith("/consume")) return Response.json(true);
    if (u.pathname.endsWith("/verify_gallery")) return Response.json(unlock);
    if (u.pathname.endsWith("/galleries"))
      return Response.json([{ id: "g", allow_downloads: allow }]);
    if (u.pathname.endsWith("/photos") && u.pathname.includes("rest/v1")) {
      const photo = { id: "p", thumb_path: "thumb" };
      if (u.searchParams.get("select").includes("storage_path"))
        photo.storage_path = "original";
      return Response.json([photo]);
    }
    if (u.pathname.includes("/object/sign/")) {
      const { paths } = JSON.parse(opts.body);
      signed.push(...paths);
      return Response.json(
        paths.map((path) => ({ path, signedURL: "/signed/" + path })),
      );
    }
    if (u.pathname.endsWith("/gallery_feedback"))
      return new Response(null, { status: 201 });
    if (u.pathname.endsWith("/audit_events"))
      return new Response(null, { status: 201 });
    throw Error("Unexpected request");
  });
  const call = async (body) => {
    const res = {
      setHeader() {},
      status(n) {
        this.code = n;
        return this;
      },
      json(data) {
        return [this.code || 200, data];
      },
    };
    return handler(
      {
        headers: { "content-type": "application/json" },
        method: "POST",
        socket: { remoteAddress: "local" },
        body: { action: "portal", slug: "legacy", ...body },
      },
      res,
    );
  };
  assert.deepEqual(await call({ code: "bad" }), [200, { locked: true }]);
  assert.deepEqual(signed, []);
  const reply = {
    action: "feedback",
    feedback: "private",
    testimonial: "quote",
    consent: true,
  };
  assert.deepEqual(await call(reply), [200, { locked: true }]);
  unlock = true;
  assert.equal((await call({ ...reply, consent: false }))[0], 400);
  assert.equal((await call(reply))[0], 200);
  const [status, data] = await call({});
  assert.equal(status, 200);
  assert.deepEqual(signed, ["thumb"]);
  assert(!JSON.stringify(data).includes("original"));
  assert.equal(
    (await call({ action: "save", notes: "ok", favorites: ["foreign"] }))[0],
    400,
  );
  allow = true;
  assert.equal((await call({}))[0], 200);
  assert(signed.includes("original"));
});
