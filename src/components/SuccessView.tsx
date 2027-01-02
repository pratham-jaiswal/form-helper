import type { RefObject } from "react";
import { CheckCircle2, Copy, ExternalLink, Plus } from "lucide-react";
import type { SharingMode } from "./PreviewView";
import type { TranslationStrings } from "../lib/i18n";

export type FormResult = {
  editUrl: string;
  responderUrl: string;
  sharing: "anyone_with_link" | "restricted_or_unknown";
};

type SuccessViewProps = {
  result: FormResult;
  formMode: "create" | "edit";
  sharingMode?: SharingMode;
  copied: boolean;
  manualCopy: boolean;
  text: TranslationStrings;
  viewHeading: RefObject<HTMLHeadingElement | null>;
  onCopyLink: () => void;
  onReset: () => void;
};

export function SuccessView({
  result,
  formMode,
  sharingMode,
  copied,
  manualCopy,
  text,
  viewHeading,
  onCopyLink,
  onReset,
}: SuccessViewProps) {
  return (
    <section className="success-view" aria-labelledby="success-title">
      <span className="success-icon"><CheckCircle2 size={38} strokeWidth={1.8} aria-hidden="true" /></span>
      <h1 id="success-title" ref={viewHeading} tabIndex={-1}>{text.done}</h1>
      <p>{formMode === "edit" ? text.saved : text.success}</p>
      {result.sharing !== "anyone_with_link" && (!sharingMode || sharingMode === "anyone") ? (
        <p className="sharing-notice">{text.linkWarning}</p>
      ) : sharingMode && sharingMode !== "anyone" ? (
        <p className="sharing-notice is-confirmed">{text.sharingConfirmedPrivate}</p>
      ) : null}
      <div className="success-actions">
        <a className="button primary" href={result.editUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} aria-hidden="true" />{text.open}</a>
        <button className="button secondary" type="button" onClick={onCopyLink}><Copy size={17} aria-hidden="true" />{copied ? text.copied : text.copy}</button>
        <button className="button text-button" type="button" onClick={onReset}><Plus size={17} aria-hidden="true" />{text.newForm}</button>
      </div>
      {manualCopy && (
        <label className="manual-copy">
          {text.linkManual}
          <input readOnly value={result.responderUrl} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
    </section>
  );
}
