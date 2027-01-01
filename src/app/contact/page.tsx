import type { Metadata } from "next";
import { ContactView } from "../../components/InfoPages";

export const metadata: Metadata = {
  title: "Contact | FormHelper",
  description: "Get in touch with the creator of FormHelper.",
};

export default function ContactPage() {
  return <ContactView />;
}
