export interface ToastProps {
  message: string;
  visible: boolean;
}

export function Toast({ message, visible }: ToastProps) {
  return (
    <div
      id="toast"
      className={`toast${visible ? ' show' : ''}`}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}

export default Toast;
