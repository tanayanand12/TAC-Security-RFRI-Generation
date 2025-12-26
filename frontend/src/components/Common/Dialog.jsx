import React from "react";

export const Dialog = ({ open = false, onOpenChange, children, overlayClosable = true }) => {
  if (!open) return null;

  const handleOverlayClick = (e) => {
    // Close when clicking the semi-transparent overlay (if enabled)
    if (!overlayClosable) return;
    if (onOpenChange) onOpenChange(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-in fade-in-0 duration-200">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-md animate-in fade-in-0 duration-300"
        onClick={handleOverlayClick}
      />
      <div className="relative z-10 w-full px-4 sm:px-6 animate-in zoom-in-95 duration-200">
        {children}
      </div>
    </div>
  );
};

export const DialogContent = ({ className = "", children }) => {
  const handleContentClick = (e) => {
    e.stopPropagation();
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      onClick={handleContentClick}
      className={`
        mx-auto bg-white text-foreground rounded-2xl shadow-2xl border border-gray-200/50 
        backdrop-blur-xl animate-in slide-in-from-bottom-4 duration-200
        ${className}
      `}
    >
      {children}
    </section>
  );
};

export const DialogHeader = ({ className = "", children }) => {
  return (
    <header className={`flex items-center justify-between ${className}`}>
      {children}
    </header>
  );
};

export const DialogTitle = ({ className = "", children }) => {
  return (
    <h2 className={`text-xl font-bold leading-none tracking-tight ${className}`}>
      {children}
    </h2>
  );
};

export default {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
};
