import { useEffect, type Dispatch, type SetStateAction } from "react";

// Automatically clear a message after the specified duration.
function useAutoDismiss(
  message: string,
  setMessage: Dispatch<SetStateAction<string>>,
  duration = 5000,
) {
  useEffect(() => {
    // Do not start a timer when there is no message to display.
    if (!message) return;

    // Clear the message after the duration expires.
    const timeoutId = window.setTimeout(() => {
      setMessage("");
    }, duration);

    // Cancel the previous timer when the message changes or the component unmounts.
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [message, setMessage, duration]);
}

export default useAutoDismiss;