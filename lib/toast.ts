export type ToastVariant = "success" | "error" | "info";

export type ToastInput = { message: string; variant?: ToastVariant };

type Listener = (toast: ToastInput) => void;

const listeners = new Set<Listener>();

/** Fire-and-forget notification, picked up by the <Toaster/> mounted once in the dashboard layout. */
export function toast(message: string, variant: ToastVariant = "info") {
  for (const listener of listeners) listener({ message, variant });
}

toast.success = (message: string) => toast(message, "success");
toast.error = (message: string) => toast(message, "error");

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
