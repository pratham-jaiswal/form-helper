import type { Metadata } from "next";
import { PrivacyView } from "../../components/InfoPages";

export const metadata: Metadata = {
  title: "Privacy Policy | FormHelper",
  description:
    "How FormHelper handles your Google account connection, chat prompts, cookies, and data rights.",
};

export default function PrivacyPage() {
  return <PrivacyView />;
}
