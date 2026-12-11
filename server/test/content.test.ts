import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { pool } from "../config/db.ts";
import { resetDatabase } from "./db.ts";
import { loggedIn, publishedSet } from "./helpers.ts";

// Phase 8: the content routes (subjects, sets and cards).

type Method = "get" | "post" | "patch" | "delete";

function send(method: Method, url: string, cookie?: string, body?: object) {
  let req = request(app)[method](url);
  if (cookie) req = req.set("Cookie", cookie);
  return body ? req.send(body) : req;
}

const ADMIN = "/api/v1/admin/subjects";
const PUBLIC = "/api/v1/subjects";

let admin: Awaited<ReturnType<typeof loggedIn>>;

beforeEach(async () => {
  await resetDatabase();
  admin = await loggedIn("admin");
});

async function createSubject(name: string, description = "About it.") {
  return send("post", ADMIN, admin.cookie, { name, description });
}

async function insertSubject(name: string, slug: string, status = "draft") {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO subjects (name, slug, description, status)
     VALUES ($1, $2, 'About it.', $3) RETURNING id`,
    [name, slug, status],
  );
  return rows[0].id;
}

async function insertSet(
  subjectId: string,
  name: string,
  slug: string,
  status = "draft",
) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO sets (subject_id, name, slug, description, status)
     VALUES ($1, $2, $3, 'About it.', $4) RETURNING id`,
    [subjectId, name, slug, status],
  );
  return rows[0].id;
}

describe("admin subjects", () => {
  it("creates a draft subject with a slug from its name and records the admin", async () => {
    const res = await createSubject("Promises & Async");

    expect(res.status).toBe(201);
    expect(res.body.data.data).toMatchObject({
      name: "Promises & Async",
      slug: "promises-and-async",
      status: "draft",
    });
    const { rows } = await pool.query(
      "SELECT created_by FROM subjects WHERE slug = 'promises-and-async'",
    );
    expect(String(rows[0].created_by)).toBe(admin.id);
  });

  it("gives a reserved or taken slug a -2 suffix", async () => {
    const reserved = await createSubject("New");
    expect(reserved.body.data.data.slug).toBe("new-2");

    await createSubject("C Sharp");
    // Slugs the same as "C Sharp", but a different name.
    const clash = await createSubject("C-Sharp");
    expect(clash.status).toBe(201);
    expect(clash.body.data.data.slug).toBe("c-sharp-2");
  });

  it("changes the slug on rename, and the old URL then 404s", async () => {
    await createSubject("Old Name");

    const res = await send("patch", `${ADMIN}/old-name`, admin.cookie, {
      name: "Fresh Name",
    });

    expect(res.status).toBe(200);
    expect(res.body.data.data.slug).toBe("fresh-name");
    expect((await send("get", `${ADMIN}/old-name`, admin.cookie)).status).toBe(
      404,
    );
    expect(
      (await send("get", `${ADMIN}/fresh-name`, admin.cookie)).status,
    ).toBe(200);
  });

  it("keeps the slug when only the case of the name changes", async () => {
    await createSubject("sql");

    const res = await send("patch", `${ADMIN}/sql`, admin.cookie, {
      name: "SQL",
    });

    expect(res.status).toBe(200);
    expect(res.body.data.data).toMatchObject({ name: "SQL", slug: "sql" });
  });

  it("deletes a subject with 204 and then 404s", async () => {
    await createSubject("Gone");

    expect((await send("delete", `${ADMIN}/gone`, admin.cookie)).status).toBe(
      204,
    );
    expect((await send("get", `${ADMIN}/gone`, admin.cookie)).status).toBe(404);
  });
});

describe("validation", () => {
  it.each([
    ["no name", { description: "About it." }, "name"],
    ["a blank name", { name: "   ", description: "About it." }, "name"],
    ["a 61 character name", { name: "a".repeat(61), description: "x" }, "name"],
    ["no description", { name: "Name" }, "description"],
    [
      "a 201 character description",
      { name: "Name", description: "d".repeat(201) },
      "description",
    ],
  ])("refuses a subject with %s", async (_label, body, field) => {
    const res = await send("post", ADMIN, admin.cookie, body);
    expect(res.status).toBe(400);
    expect(res.body.field).toBe(field);
  });

  it("refuses a bad status on update", async () => {
    await createSubject("Name");
    const res = await send("patch", `${ADMIN}/name`, admin.cookie, {
      status: "archived",
    });
    expect(res.status).toBe(400);
    expect(res.body.field).toBe("status");
  });

  it("refuses a duplicate subject name, ignoring case, with a 409", async () => {
    await createSubject("Python");
    const res = await createSubject("PYTHON");
    expect(res.status).toBe(409);
    expect(res.body.field).toBe("name");
  });

  it("refuses a duplicate set name in a subject but allows it in another", async () => {
    await createSubject("One");
    await createSubject("Two");
    const body = { name: "Basics", description: "About it." };
    expect(
      (await send("post", `${ADMIN}/one/sets`, admin.cookie, body)).status,
    ).toBe(201);

    const dupe = await send("post", `${ADMIN}/one/sets`, admin.cookie, {
      ...body,
      name: "basics",
    });
    expect(dupe.status).toBe(409);
    expect(dupe.body.field).toBe("name");

    const other = await send("post", `${ADMIN}/two/sets`, admin.cookie, body);
    expect(other.status).toBe(201);
    expect(other.body.data.data.slug).toBe("basics");
  });

  it("refuses an empty or too long card question, and a missing answer", async () => {
    const { url } = await publishedSet(0);
    const cards = `${ADMIN}/javascript/sets/basics/cards`;
    void url;

    const empty = await send("post", cards, admin.cookie, {
      question: " ",
      answer: "A.",
    });
    expect(empty.status).toBe(400);
    expect(empty.body.field).toBe("question");

    const long = await send("post", cards, admin.cookie, {
      question: "q".repeat(301),
      answer: "A.",
    });
    expect(long.body.field).toBe("question");

    const noAnswer = await send("post", cards, admin.cookie, {
      question: "Q?",
    });
    expect(noAnswer.status).toBe(400);
    expect(noAnswer.body.field).toBe("answer");
  });
});

describe("admin sets and cards", () => {
  it("creates, renames and deletes a set", async () => {
    await createSubject("Lang");
    const base = `${ADMIN}/lang/sets`;

    const created = await send("post", base, admin.cookie, {
      name: "Week 1",
      description: "About it.",
    });
    expect(created.status).toBe(201);
    expect(created.body.data.data).toMatchObject({
      slug: "week-1",
      status: "draft",
    });
    const { rows } = await pool.query(
      "SELECT created_by FROM sets WHERE slug = 'week-1'",
    );
    expect(String(rows[0].created_by)).toBe(admin.id);

    const renamed = await send("patch", `${base}/week-1`, admin.cookie, {
      name: "Week One",
    });
    expect(renamed.body.data.data.slug).toBe("week-one");
    expect((await send("get", `${base}/week-1`, admin.cookie)).status).toBe(
      404,
    );

    expect(
      (await send("delete", `${base}/week-one`, admin.cookie)).status,
    ).toBe(204);
  });

  it("creates, edits and deletes a card, recording the admin", async () => {
    await publishedSet(0);
    const base = `${ADMIN}/javascript/sets/basics/cards`;

    const created = await send("post", base, admin.cookie, {
      question: "What is a closure?",
      answer: "A function with its scope.",
    });
    expect(created.status).toBe(201);
    const id = created.body.data.data.id;
    const { rows } = await pool.query(
      "SELECT created_by FROM flashcards WHERE id = $1",
      [id],
    );
    expect(String(rows[0].created_by)).toBe(admin.id);

    const edited = await send("patch", `${base}/${id}`, admin.cookie, {
      answer: "Changed.",
    });
    expect(edited.body.data.data).toMatchObject({
      question: "What is a closure?",
      answer: "Changed.",
    });

    expect((await send("delete", `${base}/${id}`, admin.cookie)).status).toBe(
      204,
    );
    expect((await send("get", `${base}/${id}`, admin.cookie)).status).toBe(404);
  });

  it("refuses the 31st card in a set", async () => {
    await publishedSet(30);
    const res = await send(
      "post",
      `${ADMIN}/javascript/sets/basics/cards`,
      admin.cookie,
      { question: "One too many?", answer: "Yes." },
    );
    expect(res.status).toBe(409);
    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS n FROM flashcards",
    );
    expect(rows[0].n).toBe(30);
  });

  it("deletes a subject's sets and cards with it", async () => {
    await publishedSet(3);

    await send("delete", `${ADMIN}/javascript`, admin.cookie);

    for (const table of ["subjects", "sets", "flashcards"]) {
      const { rows } = await pool.query(
        `SELECT COUNT(*)::int AS n FROM ${table}`,
      );
      expect(rows[0].n).toBe(0);
    }
  });

  it("deletes a set's cards with it but keeps the subject", async () => {
    await publishedSet(3);

    await send("delete", `${ADMIN}/javascript/sets/basics`, admin.cookie);

    const cards = await pool.query("SELECT COUNT(*)::int AS n FROM flashcards");
    const subjects = await pool.query(
      "SELECT COUNT(*)::int AS n FROM subjects",
    );
    expect(cards.rows[0].n).toBe(0);
    expect(subjects.rows[0].n).toBe(1);
  });
});

describe("drafts", () => {
  const publicUrls = [
    `${PUBLIC}/hidden`,
    `${PUBLIC}/hidden/sets/s`,
    `${PUBLIC}/hidden/sets/s/cards`,
    `${PUBLIC}/hidden/sets/s/cards/study`,
  ];

  async function draftSubject() {
    const subjectId = await insertSubject("Hidden", "hidden", "draft");
    await insertSet(subjectId, "S", "s", "published");
  }

  it.each(["guest", "student"])(
    "hides a draft subject from a %s on every public route",
    async (who) => {
      await draftSubject();
      const cookie = who === "student" ? (await loggedIn()).cookie : undefined;

      for (const url of publicUrls) {
        expect((await send("get", url, cookie)).status, url).toBe(404);
      }
      const list = await send("get", PUBLIC, cookie);
      expect(list.body.data.data).toEqual([]);
    },
  );

  it("hides a draft set in a published subject, but not from admins", async () => {
    const subjectId = await insertSubject("Shown", "shown", "published");
    await insertSet(subjectId, "Secret", "secret", "draft");
    const set = `${PUBLIC}/shown/sets/secret`;

    expect((await send("get", set)).status).toBe(404);
    expect((await send("get", `${set}/cards`)).status).toBe(404);
    expect((await send("get", `${set}/cards/study`)).status).toBe(404);
    const subject = await send("get", `${PUBLIC}/shown`);
    expect(subject.body.data.data.sets).toEqual([]);

    const asAdmin = await send(
      "get",
      `${ADMIN}/shown/sets/secret`,
      admin.cookie,
    );
    expect(asAdmin.status).toBe(200);
  });

  it("shows a subject once published and hides it again when unpublished", async () => {
    await createSubject("Toggle");
    expect((await send("get", `${PUBLIC}/toggle`)).status).toBe(404);

    await send("patch", `${ADMIN}/toggle`, admin.cookie, {
      status: "published",
    });
    expect((await send("get", `${PUBLIC}/toggle`)).status).toBe(200);
    const list = await send("get", PUBLIC);
    expect(list.body.data.data).toHaveLength(1);

    const back = await send("patch", `${ADMIN}/toggle`, admin.cookie, {
      status: "draft",
    });
    expect(back.body.data.data.status).toBe("draft");
    expect((await send("get", `${PUBLIC}/toggle`)).status).toBe(404);
  });

  it("shows a set once published and hides it again when unpublished", async () => {
    const subjectId = await insertSubject("Shown", "shown", "published");
    await insertSet(subjectId, "Later", "later", "draft");
    const set = `${PUBLIC}/shown/sets/later`;

    await send("patch", `${ADMIN}/shown/sets/later`, admin.cookie, {
      status: "published",
    });
    expect((await send("get", set)).status).toBe(200);

    await send("patch", `${ADMIN}/shown/sets/later`, admin.cookie, {
      status: "draft",
    });
    expect((await send("get", set)).status).toBe(404);
  });
});

describe("admin subject lists", () => {
  async function names(url: string) {
    const res = await send("get", url, admin.cookie);
    return {
      res,
      names: res.body.data.data.map((s: { name: string }) => s.name),
    };
  }

  it("pages subjects ten at a time with pagination info", async () => {
    for (let i = 1; i <= 11; i++) {
      await insertSubject(`Subject ${String(i).padStart(2, "0")}`, `s-${i}`);
    }

    const first = await names(ADMIN);
    expect(first.names).toHaveLength(10);
    expect(first.res.body.pagination).toMatchObject({
      page: 1,
      pageCount: 2,
      pageSize: 10,
      total: 11,
    });

    const second = await names(`${ADMIN}?page=2`);
    expect(second.names).toEqual(["Subject 11"]);
  });

  it("searches names anywhere in them, ignoring case", async () => {
    await insertSubject("JavaScript", "js");
    await insertSubject("TypeScript", "ts");
    await insertSubject("Python", "py");

    const { names: found, res } = await names(`${ADMIN}?query=SCRIPT`);

    expect(found).toEqual(["JavaScript", "TypeScript"]);
    expect(res.body.pagination.total).toBe(2);
  });

  it("sorts names in natural order, so Week 2 comes before Week 10", async () => {
    await insertSubject("Week 10", "w10");
    await insertSubject("Week 2", "w2");
    await insertSubject("Week 1", "w1");

    expect((await names(ADMIN)).names).toEqual(["Week 1", "Week 2", "Week 10"]);
    expect((await names(`${ADMIN}?direction=desc`)).names).toEqual([
      "Week 10",
      "Week 2",
      "Week 1",
    ]);
  });

  it("sorts by set count, breaking ties by name A-Z", async () => {
    const b = await insertSubject("B", "b");
    const a = await insertSubject("A", "a");
    const c = await insertSubject("C", "c");
    await insertSet(c, "X", "x");
    await insertSet(c, "Y", "y");
    await insertSet(a, "X", "x");
    void b;

    expect((await names(`${ADMIN}?sort=sets&direction=desc`)).names).toEqual([
      "C",
      "A",
      "B",
    ]);
  });
});

describe("guest card limit", () => {
  it("gives a guest 3 cards to browse but all of them to study", async () => {
    const { url } = await publishedSet(5);

    const browse = await send("get", `${url}/cards`);
    const study = await send("get", `${url}/cards/study`);

    expect(browse.body.data.data).toHaveLength(3);
    expect(study.body.data.data).toHaveLength(5);
  });

  it("gives a logged-in student all cards to browse", async () => {
    const { url } = await publishedSet(5);
    const { cookie } = await loggedIn("student");

    const res = await send("get", `${url}/cards`, cookie);

    expect(res.body.data.data).toHaveLength(5);
  });
});
