// @vitest-environment jsdom
import { createRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PreviewView } from "@/components/PreviewView";
import { SuccessView } from "@/components/SuccessView";
import { translations } from "@/lib/i18n";

afterEach(cleanup);

describe("SuccessView", () => {
  it("renders links, manual copy input, and triggers copy and reset callbacks", () => {
    const onCopyLink = vi.fn();
    const onReset = vi.fn();
    render(
      <SuccessView
        result={{
          editUrl: "https://docs.google.com/forms/d/123/edit",
          responderUrl: "https://docs.google.com/forms/d/e/123/viewform",
          sharing: "restricted_or_unknown",
        }}
        formMode="create"
        copied={false}
        manualCopy={true}
        text={translations.en}
        viewHeading={createRef<HTMLHeadingElement>()}
        onCopyLink={onCopyLink}
        onReset={onReset}
      />,
    );

    expect(screen.getByText(translations.en.done)).toBeTruthy();
    expect(screen.getByText(translations.en.linkWarning)).toBeTruthy();
    expect(screen.getByDisplayValue("https://docs.google.com/forms/d/e/123/viewform")).toBeTruthy();
    fireEvent.click(screen.getByText(translations.en.copy));
    expect(onCopyLink).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText(translations.en.newForm));
    expect(onReset).toHaveBeenCalledOnce();
  });
});

describe("PreviewView", () => {
  const baseProps = {
    draft: {
      title: "Event RSVP",
      description: "Join us",
      collectEmail: false,
      items: [
        { title: "Full Name", type: "SHORT_TEXT" as const, required: true },
        { title: "Meal", type: "RADIO" as const, required: false, options: ["Veg", "Non-Veg"] },
      ],
    },
    draftHistoryCount: 1,
    formMode: "edit" as const,
    selectedFormId: "form_1234567890",
    sharingMode: "specific" as const,
    sharingEmails: "alice@example.com",
    sharingEmailInput: "bob",
    sharingGroupEmail: "",
    lookupAccess: { contacts: true, groups: true },
    contactMatches: { query: "bob", entries: [{ name: "Bob", email: "bob@example.com" }] },
    contactStatus: "idle" as const,
    groups: [{ name: "Core Team", email: "core@example.com" }],
    groupsOpen: false,
    groupsLoaded: true,
    groupsStatus: "idle" as const,
    groupPageToken: null,
    linkedSheetId: "sheet-1",
    responses: [{ responseId: "resp-1", respondentEmail: "a@example.com", answers: { "Full Name": ["Alice"] } }],
    email: "user@example.com",
    busy: false,
    connecting: false,
    partialLink: "",
    text: translations.en,
    viewHeading: createRef<HTMLHeadingElement>(),
  };

  it("renders questions, specific email pills, contact suggestions, and edit responses", () => {
    const onSelectSharingMode = vi.fn();
    const onAddSharingEmails = vi.fn();
    const onMoveQuestion = vi.fn();
    const onDuplicateQuestion = vi.fn();
    const onUndo = vi.fn();
    const onLoadResponses = vi.fn();
    const onCreateForm = vi.fn();

    render(
      <PreviewView
        {...baseProps}
        onBack={() => {}}
        onUndo={onUndo}
        onMoveQuestion={onMoveQuestion}
        onDuplicateQuestion={onDuplicateQuestion}
        onRememberDraft={() => {}}
        onSelectSharingMode={onSelectSharingMode}
        onSetSharingEmails={() => {}}
        onSetSharingEmailInput={() => {}}
        onAddSharingEmails={onAddSharingEmails}
        onSetSharingGroupEmail={() => {}}
        onConnectGoogle={() => {}}
        onToggleGroupsOpen={() => {}}
        onLoadGroups={() => {}}
        onLoadResponses={onLoadResponses}
        onCreateForm={onCreateForm}
      />,
    );

    expect(screen.getByText("Event RSVP")).toBeTruthy();
    expect(screen.getByText("alice@example.com")).toBeTruthy();
    expect(screen.getByText("bob@example.com")).toBeTruthy();
    expect(screen.getByText("a@example.com")).toBeTruthy();

    fireEvent.click(screen.getByText(translations.en.undo));
    expect(onUndo).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByText(translations.en.anyoneLink));
    expect(onSelectSharingMode).toHaveBeenCalledWith("anyone");

    const responsesLink = screen.getByRole("link", { name: translations.en.viewResponses }) as HTMLAnchorElement;
    expect(responsesLink.href).toBe("https://docs.google.com/forms/d/form_1234567890/edit#responses");

    fireEvent.click(screen.getByText(translations.en.save));
    expect(onCreateForm).toHaveBeenCalledOnce();
  });

  it("renders group lookup results in group sharing mode", () => {
    const onSetSharingGroupEmail = vi.fn();
    render(
      <PreviewView
        {...baseProps}
        sharingMode="group"
        groupsOpen={true}
        onBack={() => {}}
        onUndo={() => {}}
        onMoveQuestion={() => {}}
        onDuplicateQuestion={() => {}}
        onRememberDraft={() => {}}
        onSelectSharingMode={() => {}}
        onSetSharingEmails={() => {}}
        onSetSharingEmailInput={() => {}}
        onAddSharingEmails={() => {}}
        onSetSharingGroupEmail={onSetSharingGroupEmail}
        onConnectGoogle={() => {}}
        onToggleGroupsOpen={() => {}}
        onLoadGroups={() => {}}
        onLoadResponses={() => {}}
        onCreateForm={() => {}}
      />,
    );

    fireEvent.click(screen.getByText("Core Team"));
    expect(onSetSharingGroupEmail).toHaveBeenCalledWith("core@example.com");
  });

  it("hides Google Group sharing for personal @gmail.com accounts and shows Only you", () => {
    render(
      <PreviewView
        {...baseProps}
        email="personal@gmail.com"
        onBack={() => {}}
        onUndo={() => {}}
        onMoveQuestion={() => {}}
        onDuplicateQuestion={() => {}}
        onRememberDraft={() => {}}
        onSelectSharingMode={() => {}}
        onSetSharingEmails={() => {}}
        onSetSharingEmailInput={() => {}}
        onAddSharingEmails={() => {}}
        onSetSharingGroupEmail={() => {}}
        onConnectGoogle={() => {}}
        onToggleGroupsOpen={() => {}}
        onLoadGroups={() => {}}
        onLoadResponses={() => {}}
        onCreateForm={() => {}}
      />,
    );

    expect(screen.getByText("Only you")).toBeTruthy();
    expect(screen.queryByText(translations.en.group)).toBeNull();
  });
});
