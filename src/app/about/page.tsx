import type { Metadata } from "next";
import { AboutView } from "../../components/InfoPages";

export const metadata: Metadata = {
  title: "About | FormHelper",
  description: "Learn what FormHelper does, how it works, and who built it.",
};

export default function AboutPage() {
  return <AboutView />;
}
