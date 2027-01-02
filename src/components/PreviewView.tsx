import { useMemo, useState, type RefObject } from "react";
import { ArrowLeft, Check, CheckCircle2, ExternalLink, X } from "lucide-react";
import type { FormSpec } from "../lib/form-spec";
import type { TranslationStrings } from "../lib/i18n";
import { isWorkspaceEmail, mergeSharingEmails } from "../lib/sharing-emails";

export type SharingMode = "restricted" | "anyone" | "specific" | "group";
export type LookupAccess = "contacts" | "groups";
export type LookupEntry = { name: string; email: string };
export type FormResponseEntry = { responseId: string; respondentEmail?: string; answers?: Record<string, string[]> };

type PreviewViewProps = {
  draft: FormSpec;
  draftHistoryCount: number;
  formMode: "create" | "edit";
  selectedFormId: string;
  sharingMode: SharingMode;
  sharingEmails: string;
  sharingEmailInput: string;
  sharingGroupEmail: string;
  lookupAccess: { contacts: boolean; groups: boolean };
  contactMatches: { query: string; entries: LookupEntry[] };
  contactStatus: "idle" | "loading" | "error";
  groups: LookupEntry[];
  groupsOpen: boolean;
  groupsLoaded: boolean;
  groupsStatus: "idle" | "loading" | "error";
  groupPageToken: string | null;
  linkedSheetId: string;
  responses: FormResponseEntry[];
  email: string | null;
  busy: boolean;
  connecting: boolean;
  partialLink: string;
  text: TranslationStrings;
  viewHeading: RefObject<HTMLHeadingElement | null>;
  onBack: () => void;
  onUndo: () => void;
  onMoveQuestion: (index: number, direction: -1 | 1) => void;
  onDuplicateQuestion: (index: number) => void;
  onDeleteQuestion?: (index: number) => void;
  onUpdateQuestion?: (index: number, patch: { title?: string; required?: boolean; options?: string[] }) => void;
  onRememberDraft: (nextDraft: FormSpec) => void;
  onSelectSharingMode: (mode: SharingMode) => void;
  onSetSharingEmails: (updater: (previous: string) => string) => void;
  onSetSharingEmailInput: (value: string) => void;
  onAddSharingEmails: (value: string) => void;
  onSetSharingGroupEmail: (value: string) => void;
  onConnectGoogle: (access?: LookupAccess) => void;
  onToggleGroupsOpen: () => void;
  onLoadGroups: (pageToken?: string) => void;
  onLoadResponses?: () => void;
  onCreateForm: () => void;
};

export function PreviewView({
  draft,
  draftHistoryCount,
  formMode,
  selectedFormId,
  sharingMode,
  sharingEmails,
  sharingEmailInput,
  sharingGroupEmail,
  lookupAccess,
  contactMatches,
  contactStatus,
  groups,
  groupsOpen,
  groupsLoaded,
  groupsStatus,
  groupPageToken,
  linkedSheetId,
  responses,
  email,
  busy,
  connecting,
  partialLink,
  text,
  viewHeading,
  onBack,
  onUndo,
  onMoveQuestion,
  onDuplicateQuestion,
  onDeleteQuestion,
  onUpdateQuestion,
  onRememberDraft,
  onSelectSharingMode,
  onSetSharingEmails,
  onSetSharingEmailInput,
  onAddSharingEmails,
  onSetSharingGroupEmail,
  onConnectGoogle,
  onToggleGroupsOpen,
  onLoadGroups,
  onCreateForm,
}: PreviewViewProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const parsedSharingEmails = useMemo(() => mergeSharingEmails([], sharingEmails), [sharingEmails]);
  const missingSpecificEmails =
    sharingMode === "specific" && parsedSharingEmails.length === 0 && !sharingEmailInput.trim();

  return (
    <section className="preview-view" aria-labelledby="preview-title">
      <button className="back-button" type="button" disabled={busy || connecting} onClick={onBack}>
        <ArrowLeft size={17} aria-hidden="true" />{text.back}
      </button>
      <div className="preview-heading">
        <div>
          <h1 id="preview-title" ref={viewHeading} tabIndex={-1}>{text.preview}</h1>
          <p>{text.previewHint}</p>
        </div>
        <div className="preview-heading-actions">
          <span className="review-badge"><Check size={15} aria-hidden="true" />{draft.items.length}</span>
          {draftHistoryCount > 0 && <button type="button" className="button secondary compact" onClick={onUndo}>{text.undo}</button>}
        </div>
      </div>
      <div className="form-preview">
        <div className="form-heading">
          <h2>{draft.title}</h2>
          {draft.description && <p>{draft.description}</p>}
        </div>
        <ol className="questions">
          {draft.items.map((item, index) => (
            <li key={index}>
              <div className="question-top">
                <span className="question-number">{index + 1}</span>
                <div>
                  <h3>{item.title}</h3>
                  <span className="question-meta">{text.types[item.type]} · {item.required ? text.required : text.optional}</span>
                </div>
              </div>
              {"options" in item && (
                <ul className="options" aria-label={text.options}>
                  {item.options.map((option) => (
                    <li key={option}>
                      <span className={item.type === "RADIO" ? "option-radio" : "option-check"} />
                      {option}
                    </li>
                  ))}
                </ul>
              )}
              {editingIndex === index && (
                <div className="question-edit-form">
                  <label htmlFor={`question-title-${index}`}>{text.questionTitleLabel}</label>
                  <input
                    id={`question-title-${index}`}
                    type="text"
                    value={item.title}
                    disabled={busy || connecting}
                    onChange={(event) => onUpdateQuestion?.(index, { title: event.target.value })}
                  />
                  <label className="question-edit-required">
                    <input
                      type="checkbox"
                      checked={item.required}
                      disabled={busy || connecting}
                      onChange={(event) => onUpdateQuestion?.(index, { required: event.target.checked })}
                    />
                    <span>{text.requiredQuestion}</span>
                  </label>
                  {"options" in item && Array.isArray(item.options) && (
                    <>
                      <label htmlFor={`question-options-${index}`}>{text.optionsLabel}</label>
                      <textarea
                        id={`question-options-${index}`}
                        rows={Math.max(2, item.options.length)}
                        value={item.options.join("\n")}
                        disabled={busy || connecting}
                        onChange={(event) =>
                          onUpdateQuestion?.(index, {
                            options: event.target.value.split("\n"),
                          })
                        }
                      />
                    </>
                  )}
                </div>
              )}
              <div className="question-actions">
                <button type="button" onClick={() => onMoveQuestion(index, -1)} disabled={index === 0 || busy || connecting}>{text.moveUp}</button>
                <button type="button" onClick={() => onMoveQuestion(index, 1)} disabled={index === draft.items.length - 1 || busy || connecting}>{text.moveDown}</button>
                <button type="button" onClick={() => onDuplicateQuestion(index)} disabled={busy || connecting}>{text.duplicate}</button>
                <button
                  type="button"
                  aria-expanded={editingIndex === index}
                  disabled={busy || connecting}
                  onClick={() => setEditingIndex(editingIndex === index ? null : index)}
                >
                  {editingIndex === index ? text.doneEditing : text.editQuestion}
                </button>
                <button
                  type="button"
                  disabled={draft.items.length <= 1 || busy || connecting}
                  onClick={() => {
                    if (editingIndex === index) {
                      setEditingIndex(null);
                    }
                    onDeleteQuestion?.(index);
                  }}
                >
                  {text.deleteQuestion}
                </button>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <label className="sharing-option">
        <input
          type="checkbox"
          checked={draft.collectEmail}
          disabled={busy || connecting}
          onChange={(event) => onRememberDraft({ ...draft, collectEmail: event.target.checked })}
        />
        <span>
          <strong>{text.collectEmail}</strong>
          <small>{text.collectEmailHint}</small>
        </span>
      </label>
      <fieldset className="sharing-options" disabled={busy || connecting}>
        <legend>{text.whoCanRespond}</legend>
        <div className="sharing-mode-row">
          <button type="button" aria-pressed={sharingMode === "restricted"} onClick={() => onSelectSharingMode("restricted")}>{text.restricted}</button>
          <button type="button" aria-pressed={sharingMode === "specific"} onClick={() => onSelectSharingMode("specific")}>{text.specificPeople}</button>
          {isWorkspaceEmail(email) && (
            <button type="button" aria-pressed={sharingMode === "group"} onClick={() => onSelectSharingMode("group")}>{text.group}</button>
          )}
          <button type="button" aria-pressed={sharingMode === "anyone"} onClick={() => onSelectSharingMode("anyone")}>{text.anyoneLink}</button>
        </div>
        {sharingMode === "specific" && (
          <div className="email-list">
            <label htmlFor="sharing-emails">{text.emails}</label>
            <ul className="email-pills">
              {parsedSharingEmails.map((address) => (
                <li key={address.toLowerCase()}>
                  <span>{address}</span>
                  <button
                    type="button"
                    aria-label={`${text.removeEmail} ${address}`}
                    title={`${text.removeEmail} ${address}`}
                    onClick={() => onSetSharingEmails((previous) => mergeSharingEmails([], previous).filter((entry) => entry.toLowerCase() !== address.toLowerCase()).join(", "))}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <input
              id="sharing-emails"
              type="text"
              autoComplete="email"
              value={sharingEmailInput}
              onChange={(event) => {
                const value = event.target.value;
                if (value.includes(",")) {
                  const parts = value.split(",");
                  onSetSharingEmailInput(parts.pop() ?? "");
                  onAddSharingEmails(parts.join(","));
                } else {
                  onSetSharingEmailInput(value);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onAddSharingEmails(sharingEmailInput);
                  onSetSharingEmailInput("");
                }
              }}
              onBlur={(event) => {
                if (event.currentTarget.parentElement?.contains(event.relatedTarget)) return;
                onAddSharingEmails(sharingEmailInput);
                onSetSharingEmailInput("");
              }}
              onPaste={(event) => {
                const pasted = event.clipboardData.getData("text");
                if (pasted.includes(",")) {
                  event.preventDefault();
                  onAddSharingEmails(`${sharingEmailInput},${pasted}`);
                  onSetSharingEmailInput("");
                }
              }}
              placeholder="name@gmail.com, another@example.com"
            />
            {missingSpecificEmails && (
              <p className="inline-form-error" role="alert">{text.invalidEmails}</p>
            )}
            {!lookupAccess.contacts && <button className="lookup-action" type="button" onClick={() => onConnectGoogle("contacts")}>{text.connectContacts}</button>}
            {lookupAccess.contacts && contactStatus === "loading" && sharingEmailInput.trim() && <span className="lookup-status" role="status">{text.lookupLoading}</span>}
            {lookupAccess.contacts && contactStatus === "error" && (
              <span className="lookup-status" role="status">{text.lookupUnavailable}</span>
            )}
            {lookupAccess.contacts && contactStatus === "idle" && sharingEmailInput.trim() && contactMatches.query === sharingEmailInput.trim() && contactMatches.entries.length === 0 && (
              <span className="lookup-status" role="status">{text.noContacts}</span>
            )}
            {lookupAccess.contacts && sharingEmailInput.trim() && contactMatches.query === sharingEmailInput.trim() && (
              <ul className="lookup-results" aria-live="polite">
                {contactMatches.entries
                  .filter((entry) => !parsedSharingEmails.some((address) => address.toLowerCase() === entry.email.toLowerCase()))
                  .map((entry) => (
                    <li key={entry.email.toLowerCase()}>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          onAddSharingEmails(entry.email);
                          onSetSharingEmailInput("");
                        }}
                      >
                        <span>{entry.name || entry.email}</span>
                        {entry.name && <small>{entry.email}</small>}
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        )}
        {isWorkspaceEmail(email) && sharingMode === "group" && (
          <div className="email-list">
            <label htmlFor="sharing-group">{text.groupEmail}</label>
            <input
              id="sharing-group"
              type="email"
              value={sharingGroupEmail}
              onChange={(event) => onSetSharingGroupEmail(event.target.value)}
              placeholder="team@example.com"
            />
            {!lookupAccess.groups ? (
              <button className="lookup-action" type="button" onClick={() => onConnectGoogle("groups")}>{text.connectGroups}</button>
            ) : (
              <button className="lookup-action" type="button" aria-expanded={groupsOpen} onClick={onToggleGroupsOpen}>
                {groupsOpen ? text.hideGroups : text.showGroups}
              </button>
            )}
            {groupsOpen && (
              <div className="group-results">
                {groupsStatus === "loading" && <span className="lookup-status" role="status">{text.lookupLoading}</span>}
                {groupsStatus === "error" && (
                  <span className="lookup-status" role="status">{text.lookupUnavailable}</span>
                )}
                {groupsLoaded && (
                  <ul className="lookup-results">
                    {groups
                      .filter((entry) => `${entry.name} ${entry.email}`.toLowerCase().includes(sharingGroupEmail.trim().toLowerCase()))
                      .map((entry) => (
                        <li key={entry.email.toLowerCase()}>
                          <button
                            type="button"
                            onClick={() => {
                              onSetSharingGroupEmail(entry.email);
                              onToggleGroupsOpen();
                            }}
                          >
                            <span>{entry.name || entry.email}</span>
                            {entry.name && <small>{entry.email}</small>}
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
                {groupsLoaded && !groups.some((entry) => `${entry.name} ${entry.email}`.toLowerCase().includes(sharingGroupEmail.trim().toLowerCase())) && (
                  <span className="lookup-status" role="status">{text.noGroups}</span>
                )}
                {groupPageToken && (
                  <button className="lookup-action" type="button" disabled={groupsStatus === "loading"} onClick={() => onLoadGroups(groupPageToken)}>
                    {text.moreGroups}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </fieldset>
      {formMode === "edit" && selectedFormId && (
        <div className="form-tools">
          <a
            className="button secondary"
            href={`https://docs.google.com/forms/d/${encodeURIComponent(selectedFormId)}/edit#responses`}
            target="_blank"
            rel="noreferrer"
          >
            <span>{text.viewResponses}</span>
            <ExternalLink size={16} aria-hidden="true" />
          </a>
          {linkedSheetId ? (
            <a className="button secondary" href={`https://docs.google.com/spreadsheets/d/${linkedSheetId}/edit`} target="_blank" rel="noreferrer">{text.linkedSheet}</a>
          ) : (
            <p className="create-sheet-hint">{text.createSheetHint}</p>
          )}
        </div>
      )}
      {formMode === "edit" && responses.length > 0 && (
        <div className="responses-list">
          <h3>{text.viewResponses}</h3>
          {responses.slice(0, 20).map((response) => (
            <div className="response-row" key={response.responseId}>
              <strong>{response.respondentEmail || text.anonymousResponse}</strong>
              {Object.entries(response.answers ?? {}).map(([question, values]) => (
                <p key={question}><span>{question}</span>: {values.join(", ") || text.noAnswer}</p>
              ))}
            </div>
          ))}
        </div>
      )}
      {email && <p className="account-label"><CheckCircle2 size={18} aria-hidden="true" />{text.connected} {email}</p>}
      {partialLink && <div className="error-message" role="alert"><a href={partialLink} target="_blank" rel="noreferrer">{text.editPartial}</a></div>}
      <div className="preview-actions">
        <button className="button primary" type="button" disabled={busy || connecting || missingSpecificEmails} onClick={onCreateForm}>
          <Check size={18} aria-hidden="true" />
          {busy ? (formMode === "edit" ? text.saving : text.creating) : connecting ? text.connecting : email ? (formMode === "edit" ? text.save : text.create) : text.connect}
        </button>
        <button className="button secondary" type="button" disabled={busy || connecting} onClick={onBack}>{text.change}</button>
      </div>
    </section>
  );
}
