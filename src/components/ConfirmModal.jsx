import React, { useState, useEffect } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';
import './ConfirmModal.css';

let activeListener = null;

/**
 * Show an in-app styled confirmation modal instead of browser window.confirm().
 * Resolves to `true` if confirmed or `false` if cancelled/closed.
 */
export function confirmAction(options) {
  const normalized =
    typeof options === 'string'
      ? { message: options }
      : options || {};

  if (!activeListener) {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    activeListener({
      title: normalized.title || 'Please Confirm',
      message: normalized.message || 'Are you sure you want to proceed?',
      confirmText: normalized.confirmText || 'Confirm',
      cancelText: normalized.cancelText || 'Cancel',
      variant: normalized.variant || 'danger',
      resolve,
    });
  });
}

const ConfirmModalHost = () => {
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    activeListener = (nextDialog) => setDialog(nextDialog);
    return () => {
      activeListener = null;
    };
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        dialog.resolve(false);
        setDialog(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog]);

  if (!dialog) return null;

  const handleClose = (confirmed) => {
    dialog.resolve(confirmed);
    setDialog(null);
  };

  const isDanger = dialog.variant !== 'primary';

  return (
    <div
      className="mp-confirm-overlay"
      onClick={() => handleClose(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mp-confirm-title"
    >
      <div className="mp-confirm-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="mp-confirm-x"
          onClick={() => handleClose(false)}
          aria-label="Close confirmation"
        >
          <X size={17} />
        </button>

        <div className={`mp-confirm-icon ${isDanger ? 'danger' : 'primary'}`}>
          {isDanger ? <AlertTriangle size={24} /> : <HelpCircle size={24} />}
        </div>

        <h3 id="mp-confirm-title" className="mp-confirm-title">
          {dialog.title}
        </h3>
        <p className="mp-confirm-message">{dialog.message}</p>

        <div className="mp-confirm-actions">
          <button
            type="button"
            className="mp-confirm-btn cancel"
            onClick={() => handleClose(false)}
          >
            {dialog.cancelText}
          </button>
          <button
            type="button"
            className={`mp-confirm-btn ${isDanger ? 'danger' : 'primary'}`}
            onClick={() => handleClose(true)}
            autoFocus
          >
            {dialog.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModalHost;
