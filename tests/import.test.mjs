import test from "node:test";
import assert from "node:assert/strict";
import { copyGallery } from "../src/lib/importGallery.ts";
function fixture() {
  const g = {
    id: "album",
    slug: "client",
    cover_path: "album/thumb-1.jpg",
    is_public: true,
    allow_downloads: true,
  };
  const rows = Array.from({ length: 234 }, (_, i) => ({
    id: String(i),
    storage_path: "album/" + i + ".jpg",
    thumb_path: "album/thumb-" + i + ".jpg",
    sort_order: i,
    is_preview: i < 18,
  }));
  const copies = new Map(),
    stored = new Map();
  let gallery = null;
  const source = {
    from(name) {
      assert.equal(name, "photos");
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        order() {
          return this;
        },
        range(a, b) {
          return {
            throwOnError: () => ({
              data: rows.slice(a, b + 1),
              count: rows.length,
            }),
          };
        },
      };
    },
    storage: {
      from: () => ({ download: (path) => ({ data: new Blob([path]) }) }),
    },
  };
  const dest = {
    from(table) {
      let id;
      return {
        select() {
          return this;
        },
        eq(k, v) {
          if (k === "id") id = v;
          return this;
        },
        maybeSingle() {
          return this;
        },
        single() {
          return this;
        },
        insert(v) {
          if (table === "galleries") gallery = { ...v, code_hash: "locked" };
          else {
            assert(!copies.has(v.id));
            copies.set(v.id, v);
          }
          return this;
        },
        update(v) {
          Object.assign(gallery, v);
          return this;
        },
        throwOnError() {
          return { data: table === "galleries" ? gallery : copies.get(id) };
        },
      };
    },
    storage: {
      from: () => ({
        upload(path, blob, options) {
          assert.equal(options.upsert, false);
          if (stored.has(path)) return { error: { message: "Already exists" } };
          stored.set(path, blob);
          return {};
        },
        download: (path) => ({ data: stored.get(path) }),
      }),
    },
  };
  return {
    run: () => copyGallery(source, dest, g, "new-owner", () => {}),
    copies,
    stored,
    rows,
    gallery: () => gallery,
  };
}
test("copy 234 original/preview pairs privately and resume without duplication", async () => {
  const f = fixture();
  assert.equal(await f.run(), 234);
  assert.equal(f.stored.size, 468);
  assert.equal(f.gallery().is_public, false);
  assert.equal(f.gallery().allow_downloads, false);
  assert.equal(f.gallery().cover_path, "album/thumb-1.jpg");
  assert.equal(f.gallery().owner_id, "new-owner");
  assert.equal([...f.copies.values()].filter((p) => p.is_preview).length, 18);
  assert.equal(await f.run(), 234);
  assert.equal(f.copies.size, 234);
});
test("stop on conflicting bytes or foreign paths", async () => {
  const f = fixture();
  f.stored.set("album/0.jpg", new Blob(["wrong"]));
  await assert.rejects(f.run(), /Verification failed/);
  assert.equal(f.copies.size, 0);
  f.rows[0].storage_path = "another/0.jpg";
  await assert.rejects(f.run(), /Unexpected photo location/);
});
