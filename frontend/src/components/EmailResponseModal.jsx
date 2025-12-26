import React, { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function EmailResponseModal({
  open,
  onClose,
  onSend,
  fetchEmails,
  latestProposalPdf,
  title = "Email Response",
  defaultSubject,
  defaultBody,
}) {
  const [emails, setEmails] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const emailInputRef = useRef(null);
  const [toInput, setToInput] = useState("");
  const [toList, setToList] = useState([]);
  const [removedEmails, setRemovedEmails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const [subject, setSubject] = useState(defaultSubject || "Re: Proposal Update");
  const [body, setBody] = useState(
    defaultBody || "Hi,\n\nPlease find the updated proposal attached.\n\nThanks,\nTeam"
  );
  const didEditSubject = useRef(false);
  const didEditBody = useRef(false);
  const isValidEmail = useCallback((v) =>
    /^(?:[a-zA-Z0-9_'^&+\-])+(?:\.(?:[a-zA-Z0-9_'^&+\-])+)*@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/.test(v), []);

  // Focus the input when the modal opens
  useEffect(() => {
    if (open && emailInputRef.current) {
      emailInputRef.current.focus();
    }
  }, [open]);

  // Cleanup state when modal closes
  useEffect(() => {
    if (!open) {
      // Reset states when modal closes
      setToInput("");
      setRemovedEmails([]);
      didEditSubject.current = false;
      didEditBody.current = false;
    }
  }, [open]);

  // Fetch emails and prefill recipient list when opening (run once per open)
  useEffect(() => {
    if (!open) return;
    (async () => {
      setLoading(true);
      const data = fetchEmails ? await fetchEmails() : [];
      const arr = Array.isArray(data) ? data : [];
      setEmails(arr);

      const initial = arr
        .map((e) => e?.email || e?.from)
        .filter((v) => Boolean(v) && isValidEmail(v));
      
      if (initial.length && toList.length === 0 && removedEmails.length === 0) {
        setToList(Array.from(new Set(initial)));
      }
      setLoading(false);
    })();
  }, [open, fetchEmails]);

  // Apply defaults when provided, but do not override user edits
  useEffect(() => {
    if (!open) return;
    if (defaultSubject && !didEditSubject.current) setSubject(defaultSubject);
    if (defaultBody && !didEditBody.current) setBody(defaultBody);
  }, [defaultSubject, defaultBody, open]);

  // Track manual edits so incoming defaults don't reset user content
  const onSubjectChange = useCallback((e) => {
    didEditSubject.current = true;
    setSubject(e.target.value);
  }, []);
  const onBodyChange = useCallback((e) => {
    didEditBody.current = true;
    setBody(e.target.value);
  }, []);

  

  const addTo = useCallback(() => {
    const v = toInput.trim();
    if (loading) return;
    if (!v || !isValidEmail(v)) return;
    setToList((p) => Array.from(new Set([...p, v])));
    setToInput("");
    // Refocus the input after adding an email
    if (emailInputRef.current) {
      emailInputRef.current.focus();
    }
  }, [toInput, loading, isValidEmail]);

  const removeTo = useCallback((v) => {
    setToList((p) => p.filter((x) => x !== v));
    setRemovedEmails((p) => [...new Set([...p, v])]);
    // Refocus the input after removing an email
    if (emailInputRef.current) {
      setTimeout(() => emailInputRef.current?.focus(), 0);
    }
  }, []);

  const restoreEmail = useCallback((v) => {
    setRemovedEmails((p) => p.filter((x) => x !== v));
    setToList((p) => [...new Set([...p, v])]);
    // Refocus the input after restoring an email
    if (emailInputRef.current) {
      setTimeout(() => emailInputRef.current?.focus(), 0);
    }
  }, []);

  const handleSend = async () => {
    if (!toList.length || loading || sending) return;
    try {
      setSending(true);
      await onSend?.({ to: toList, subject, body, attachment: latestProposalPdf || null });
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  const toInputInvalid = toInput.trim().length > 0 && !isValidEmail(toInput.trim());

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-5 px-6 py-5 max-h-[70vh] overflow-y-auto">
          {/* To */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">To</label>
            <div className="flex flex-wrap items-center gap-2 rounded-lg border px-2 py-2 focus-within:ring-2 focus-within:ring-blue-500">
              {toList.map((v) => (
                <span
                  key={v}
                  className="flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-sm"
                >
                  {v}
                  <button
                    onClick={() => removeTo(v)}
                    className="text-gray-500 hover:text-red-500"
                  >
                    ×
                  </button>
                </span>
              ))}
              {loading && toList.length === 0 && (
                <>
                  <span className="h-6 w-28 animate-pulse rounded-full bg-gray-200" />
                  <span className="h-6 w-24 animate-pulse rounded-full bg-gray-200" />
                  <span className="h-6 w-32 animate-pulse rounded-full bg-gray-200" />
                </>
              )}
              <input
                ref={emailInputRef}
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTo())}
                placeholder="Add email"
                className="flex-1 min-w-[160px] border-none text-sm focus:outline-none"
                disabled={loading || sending}
              />
            </div>
            {toInputInvalid && (
              <p className="mt-1 text-xs text-red-600">Please enter a valid email address.</p>
            )}

            {removedEmails.length > 0 && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="mb-2 text-xs font-medium text-red-700">Removed recipients</p>
                <div className="flex flex-wrap gap-2">
                  {removedEmails.map((v) => (
                    <span
                      key={v}
                      onClick={() => restoreEmail(v)}
                      className="cursor-pointer rounded-full border border-red-300 bg-red-100 px-3 py-1 text-xs text-red-700 hover:bg-red-200"
                    >
                      {v} ↺
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Subject */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">Subject</label>
            <input
              value={subject}
              onChange={onSubjectChange}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              disabled={sending}
            />
          </div>

          {/* Body */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">Message</label>
            <textarea
              value={body}
              onChange={onBodyChange}
              rows={7}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              disabled={sending}
            />
          </div>

          {/* Attachment */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600">Attachment</label>
            <div className="rounded-lg border bg-gray-50 px-3 py-2 text-sm">
              {latestProposalPdf?.name || "Proposal.pdf"}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t px-6 py-4">
          <button
            onClick={onClose}
            disabled={sending}
            className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            disabled={!toList.length || loading || sending}
            onClick={handleSend}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {sending ? "Sending…" : `Send (${toList.length})`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}