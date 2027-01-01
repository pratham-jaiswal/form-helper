import type { Metadata } from "next";
import { TermsView } from "../../components/InfoPages";

export const metadata: Metadata = {
  title: "Terms of Service | FormHelper",
  description: "Terms of Service and acceptable use for FormHelper.",
};

export default function TermsPage() {
  return <TermsView />;
}
