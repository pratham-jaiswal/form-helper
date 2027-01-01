// @vitest-environment jsdom
import { createRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PreviewView } from "@/components/PreviewView";
import { SuccessView } from "@/components/SuccessView";
import { translations } from "@/lib/i18n";

afterEach(cleanup);

describe("SuccessView", () => {
  it("renders links and triggers copy and reset callbacks", () => {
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
        manualCopy={false}
        text={translations.en}
        viewHeading={createRef<HTMLHeadingElement>()}
        onCopyLink={onCopyLink}
        onReset={onReset}
      />,
    );

    expect(screen.getByText(translations.en.done)).toBeTruthy();
    expect(screen.getByText(translations.en.linkWarning)).toBeTruthy();
    fireEvent.click(screen.getByText(translations.en.copy));
    expect(onCopyLink).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText(translations.en.newForm));
    expect(onReset).toHaveBeenCalledOnce();
  });
});

describe("PreviewView", () => {
  it("renders draft questions and delegates sharing mode selection", () => {
    const onSelectSharingMode = vi.fn();
    render(
      <PreviewView
        draft={{
          title: "Event RSVP",
          description: "Join us",
          collectEmail: false,
          items: [{ title: "Full Name", type: "SHORT_TEXT", required: true }],
        }}
        draftHistoryCount={0}
        formMode="create"
        selectedFormId=""
        sharingMode="restricted"
        sharingEmails=""
        sharingEmailInput=""
        sharingGroupEmail=""
        lookupAccess={{ contacts: false, groups: false }}
        contactMatches={{ query: "", entries: [] }}
        contactStatus="idle"
        groups={[]}
        groupsOpen={false}
        groupsLoaded={false}
        groupsStatus="idle"
        groupPageToken={null}
        linkedSheetId=""
        responses={[]}
        email="user@example.com"
        busy={false}
        connecting={false}
        partialLink=""
        text={translations.en}
        viewHeading={createRef<HTMLHeadingElement>()}
        onBack={() => {}}
        onUndo={() => {}}
        onMoveQuestion={() => {}}
        onDuplicateQuestion={() => {}}
        onRememberDraft={() => {}}
        onSelectSharingMode={onSelectSharingMode}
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

    expect(screen.getByText("Event RSVP")).toBeTruthy();
    expect(screen.getByText("Full Name")).toBeTruthy();
    fireEvent.click(screen.getByText(translations.en.anyoneLink));
    expect(onSelectSharingMode).toHaveBeenCalledWith("anyone");
  });
});
