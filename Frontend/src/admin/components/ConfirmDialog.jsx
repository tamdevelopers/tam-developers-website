import { createContext, useCallback, useContext, useRef, useState } from "react";

const DialogContext = createContext(null);

// Wraps the admin panel once. Provides confirm() and notify() to any page.
export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);

  const close = (result) => {
    if (resolverRef.current) resolverRef.current(result);
    resolverRef.current = null;
    setDialog(null);
  };

  // Shows a Cancel/Confirm popup. Resolves to true or false.
  const confirm = useCallback(
    (message, { title = "Please confirm", okText = "Yes, continue", danger = false } = {}) =>
      new Promise((resolve) => {
        resolverRef.current = resolve;
        setDialog({ type: "confirm", message, title, okText, danger });
      }),
    [],
  );

  // Shows an information popup with an OK button.
  const notify = useCallback(
    (message, { title = "Notice" } = {}) =>
      new Promise((resolve) => {
        resolverRef.current = () => resolve();
        setDialog({ type: "notice", message, title });
      }),
    [],
  );

  return (
    <DialogContext.Provider value={{ confirm, notify }}>
      {children}

      {dialog && (
        <>
          <div className="modal d-block" tabIndex="-1" role="dialog" style={{ zIndex: 1080 }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow" style={{ borderRadius: 14, overflow: "hidden" }}>
                <div className="px-4 pt-4 pb-2" style={{ borderTop: "5px solid #ffc300" }}>
                  <h5 className="fw-bold mb-2" style={{ color: "#2a2100" }}>{dialog.title}</h5>
                  <p className="mb-0 text-muted" style={{ whiteSpace: "pre-line" }}>{dialog.message}</p>
                </div>
                <div className="d-flex justify-content-end gap-2 px-4 pb-4 pt-3">
                  {dialog.type === "confirm" && (
                    <button type="button" className="btn btn-outline-secondary" onClick={() => close(false)}>
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn fw-semibold ${dialog.danger ? "btn-danger" : "btn-warning"}`}
                    onClick={() => close(true)}
                  >
                    {dialog.type === "confirm" ? dialog.okText : "OK"}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show" style={{ zIndex: 1070 }} />
        </>
      )}
    </DialogContext.Provider>
  );
}

// Use in any page: const { confirm, notify } = useDialog();
export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("useDialog must be used inside DialogProvider");
  return ctx;
}