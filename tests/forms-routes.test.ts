import { beforeEach, describe, expect, it, vi } from "vitest";

const mockLoadGoogleCredentials = vi.fn();
const mockStoreGoogleCredentials = vi.fn();
const mockCreateGoogleForm = vi.fn();
const mockClaimFormOperation = vi.fn();
const mockGetFormOperation = vi.fn();
const mockSetFormOperationId = vi.fn();
const mockFinishFormOperation = vi.fn();

vi.mock("@/lib/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/session")>();
  return {
    ...actual,
    loadGoogleCredentials: mockLoadGoogleCredentials,
    storeGoogleCredentials: mockStoreGoogleCredentials,
    withActiveDeviceLock: async (_sub: string, fn: () => Promise<unknown>) => fn(),
  };
});

vi.mock("@/lib/google-oauth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/google-oauth")>();
  return {
    ...actual,
    createGoogleClient: () => ({
      setCredentials: vi.fn(),
      getAccessToken: vi.fn(async () => ({ token: "fresh-token" })),
      credentials: { expiry_date: Date.now() + 3600_000 },
    }),
  };
});

vi.mock("@/lib/google-forms", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/google-forms")>();
  return {
    ...actual,
    createGoogleForm: mockCreateGoogleForm,
  };
});

vi.mock("@/lib/store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/store")>();
  return {
    ...actual,
    claimFormOperation: mockClaimFormOperation,
    getFormOperation: mockGetFormOperation,
    setFormOperationId: mockSetFormOperationId,
    finishFormOperation: mockFinishFormOperation,
  };
});

const { POST: createPost } = await import("@/app/api/forms/create/route");
const { GET: listGet } = await import("@/app/api/forms/list/route");
const { GET: formGet, PATCH: formPatch } = await import("@/app/api/forms/[formId]/route");
const { GET: responsesGet } = await import("@/app/api/forms/[formId]/responses/route");

const validForm = {
  title: "RSVP",
  description: "",
  collectEmail: false,
  items: [{ title: "Name", type: "SHORT_TEXT", required: true }],
};

describe("forms routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GCP_CLIENT_ID = "cid";
    process.env.GCP_CLIENT_SECRET = "csec";
  });

  it("validates origins, payloads, and formId parameters", async () => {
    const cross = new Request("http://localhost:3000/api/forms/create", {
      method: "POST",
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect((await createPost(cross)).status).toBe(403);

    const badBody = new Request("http://localhost:3000/api/forms/create", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ operationId: "not-a-uuid" }),
    });
    expect((await createPost(badBody)).status).toBe(400);
    expect((await listGet(new Request("https://example.com/api/forms/list"))).status).toBe(403);

    const invalidIdGet = await formGet(new Request("http://localhost:3000/api/forms/bad"), {
      params: Promise.resolve({ formId: "bad" }),
    });
    expect(invalidIdGet.status).toBe(400);

    const invalidIdPatch = await formPatch(
      new Request("http://localhost:3000/api/forms/bad", {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ formId: "bad" }) },
    );
    expect(invalidIdPatch.status).toBe(400);

    const invalidIdResponses = await responsesGet(new Request("http://localhost:3000/api/forms/bad/responses"), {
      params: Promise.resolve({ formId: "bad" }),
    });
    expect(invalidIdResponses.status).toBe(400);
  });

  it("creates a form and returns 401 when unauthenticated", async () => {
    mockLoadGoogleCredentials.mockResolvedValueOnce(null);
    const unauth = await createPost(
      new Request("http://localhost:3000/api/forms/create", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ operationId: "11111111-1111-4111-8111-111111111111", form: validForm }),
      }),
    );
    expect(unauth.status).toBe(401);

    mockLoadGoogleCredentials.mockResolvedValueOnce({ sub: "u1", email: "a@example.com", access_token: "tok" });
    mockClaimFormOperation.mockResolvedValueOnce("new");
    mockCreateGoogleForm.mockResolvedValueOnce({
      formId: "form_1234567890",
      editUrl: "https://docs.google.com/forms/d/form_1234567890/edit",
      responderUrl: "https://docs.google.com/forms/d/e/form_1234567890/viewform",
      sharing: "restricted_or_unknown",
    });

    const ok = await createPost(
      new Request("http://localhost:3000/api/forms/create", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ operationId: "11111111-1111-4111-8111-111111111111", form: validForm }),
      }),
    );
    expect(ok.status).toBe(200);
    expect(mockFinishFormOperation).toHaveBeenCalledOnce();
  });

  it("lists forms, loads a form, and loads responses when authenticated", async () => {
    mockLoadGoogleCredentials.mockResolvedValue({ sub: "u1", email: "a@example.com", access_token: "tok" });
    const prevFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (url: string | URL) => {
      const target = String(url);
      if (target.includes("drive/v3/files?")) {
        return Response.json({ files: [{ id: "form_1234567890", name: "RSVP" }] });
      }
      if (target.includes("permissions")) {
        return Response.json({ permissions: [] });
      }
      if (target.includes("/responses")) {
        return Response.json({ responses: [{ responseId: "r1", answers: { q1: { textAnswers: { answers: [{ value: "Alice" }] } } } }] });
      }
      if (target.includes("fields=items/itemId,items/title")) {
        return Response.json({ items: [{ itemId: "q1", title: "Name" }] });
      }
      return Response.json({
        info: { title: "RSVP", description: "" },
        settings: { emailCollectionType: "DO_NOT_COLLECT" },
        items: [{ title: "Name", questionItem: { question: { required: true, textQuestion: { paragraph: false } } } }],
      });
    }) as unknown as typeof fetch;

    try {
      const listRes = await listGet(new Request("http://localhost:3000/api/forms/list"));
      expect(listRes.status).toBe(200);
      expect(await listRes.json()).toEqual({ forms: [{ id: "form_1234567890", name: "RSVP" }] });

      const getRes = await formGet(new Request("http://localhost:3000/api/forms/form_1234567890"), {
        params: Promise.resolve({ formId: "form_1234567890" }),
      });
      expect(getRes.status).toBe(200);
      const formJson = await getRes.json();
      expect(formJson.form.title).toBe("RSVP");

      const respRes = await responsesGet(new Request("http://localhost:3000/api/forms/form_1234567890/responses"), {
        params: Promise.resolve({ formId: "form_1234567890" }),
      });
      expect(respRes.status).toBe(200);
      const respJson = await respRes.json();
      expect(respJson.responses).toHaveLength(1);
    } finally {
      globalThis.fetch = prevFetch;
    }
  });
});
