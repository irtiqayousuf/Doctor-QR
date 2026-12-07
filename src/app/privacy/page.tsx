import { LongTextPage } from "@/components/patient/LongTextPage";

/** P-6. PLACEHOLDER CONTENT: agents never write legal text (AGENTS.md 9.1). */
export default function PrivacyPage() {
  return (
    <LongTextPage title="Privacy notice">
      <h2>What we store</h2>
      <p>[Placeholder] The patient&apos;s name and mobile number, and the booking time.</p>
      <h2>Why we store it</h2>
      <p>[Placeholder] To manage the visit and send WhatsApp updates about it.</p>
      <h2>How long we keep it</h2>
      <p>[Placeholder] To be decided with the lawyer.</p>
      <h2>Your choices</h2>
      <p>[Placeholder] How to ask for your data to be deleted.</p>
    </LongTextPage>
  );
}
