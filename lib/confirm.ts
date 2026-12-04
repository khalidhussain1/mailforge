export type ConfirmRequest = { message: string; resolve: (value: boolean) => void };

type Listener = (request: ConfirmRequest) => void;

const listeners = new Set<Listener>();

/** Drop-in async replacement for window.confirm(), rendered by <ConfirmDialogHost/> in the
 * dashboard layout as a styled modal instead of the browser's native popup. */
export function confirmDialog(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const request: ConfirmRequest = { message, resolve };
    for (const listener of listeners) listener(request);
  });
}

export function subscribeConfirm(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
