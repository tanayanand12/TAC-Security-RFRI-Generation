import React, { useState } from "react";
import EmailResponseModal from "./EmailResponseModal";

export default function EmailResponseButton() {
  const [open, setOpen] = useState(false);

  const fetchEmails = async () => {
    await new Promise((r) => setTimeout(r, 400));
    return [
      { id: "a", from: "alpha@corp.com", subject: "Follow up", preview: "Checking in on proposal." },
      { id: "b", from: "beta@corp.com", subject: "Edits", preview: "We need minor changes." }
    ];
  };

  const latestProposalPdf = { name: "Proposal_v12.pdf", url: "/files/Proposal_v12.pdf" };

  const onSaveProposalPdf = async (file) => {
    await new Promise((r) => setTimeout(r, 300));
    console.log("Saved proposal draft:", file?.name);
  };

  const onSend = async (payload, { attachments, proposalDraftFile }) => {
    console.log("send payload", payload);
    console.log("attachments", attachments.map((f) => f.name));
    if (proposalDraftFile) console.log("proposalDraftFile", proposalDraftFile.name);
    setOpen(false);
  };

  return (
    <>
      <button onClick={() => setOpen(true)}>Email Response</button>
      <EmailResponseModal
        open={open}
        onClose={() => setOpen(false)}
        onSend={onSend}
        fetchEmails={fetchEmails}
        latestProposalPdf={latestProposalPdf}
        onSaveProposalPdf={onSaveProposalPdf}
        title="Respond via Email"
      />
    </>
  );
}
