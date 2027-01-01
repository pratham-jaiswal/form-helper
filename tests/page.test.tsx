// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";

describe("Home page", () => {
  const prevFetch = globalThis.fetch;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = prevFetch;
    vi.restoreAllMocks();
  });

  it("shows sign-in prompt when disconnected and switches language", async () => {
    globalThis.fetch = vi.fn(async () =>
      Response.json({ connected: false, email: null }),
    ) as unknown as typeof fetch;

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText("Connect Google account")).toBeTruthy();
    });

    const input = screen.getByLabelText("Or type your message") as HTMLInputElement;
    expect(input.disabled).toBe(true);

    fireEvent.click(screen.getByLabelText("Language"));
    fireEvent.click(screen.getByText("हिन्दी"));
    expect(screen.getByText("नमस्ते! आप किस लिए फॉर्म बनाना चाहते हैं?")).toBeTruthy();
  });

  it("loads connected user, sends a message, and transitions to PreviewView", async () => {
    globalThis.fetch = vi.fn(async (url: string | URL) => {
      const target = String(url);
      if (target.includes("/api/auth/google/session")) {
        return Response.json({
          connected: true,
          email: "test@example.com",
          lookupAccess: { contacts: true, groups: true },
        });
      }
      if (target.includes("/api/forms/list")) {
        return Response.json({ forms: [{ id: "form_1", name: "Existing Form" }] });
      }
      if (target.includes("/api/agent")) {
        return Response.json({
          status: "ready_to_create",
          reply_to_user: "Here is your feedback form.",
          suggestions: ["Add email"],
          form_spec: {
            title: "Feedback",
            description: "",
            collectEmail: false,
            items: [{ title: "Rating", type: "SHORT_TEXT", required: true }],
          },
        });
      }
      return Response.json({});
    }) as unknown as typeof fetch;

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText("test@example.com")).toBeTruthy();
    });

    const input = screen.getByLabelText("Or type your message") as HTMLInputElement;
    expect(input.disabled).toBe(false);
    fireEvent.change(input, { target: { value: "Make a feedback form" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Your form is ready to review")).toBeTruthy();
      expect(screen.getByText("Feedback")).toBeTruthy();
    });
  });

  it("clears chat on sign out and surfaces 409 device-in-use errors", async () => {
    globalThis.fetch = vi.fn(async (url: string | URL) => {
      const target = String(url);
      if (target.includes("/api/auth/google/session")) {
        return Response.json({
          connected: true,
          email: "test@example.com",
          lookupAccess: { contacts: false, groups: false },
        });
      }
      if (target.includes("/api/forms/list")) {
        return Response.json({ forms: [] });
      }
      if (target.includes("/api/agent")) {
        return Response.json(
          { error: "Your account is currently in use on another device. Please use one device at a time." },
          { status: 409 },
        );
      }
      if (target.includes("/api/auth/google/disconnect")) {
        return Response.json({ disconnected: true, revoked: true });
      }
      return Response.json({});
    }) as unknown as typeof fetch;

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText("test@example.com")).toBeTruthy();
    });

    const input = screen.getByLabelText("Or type your message") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Make a survey" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Your account is currently in use on another device. Please use one device at a time.")).toBeTruthy();
    });

    fireEvent.click(screen.getAllByRole("button", { name: "Sign out" })[0]);
    await waitFor(() => {
      expect(screen.getByText("Connect Google account")).toBeTruthy();
    });
    expect(screen.queryByText("Make a survey")).toBeNull();
  });
});
