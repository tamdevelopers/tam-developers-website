import { useEffect, useState } from "react";

// Like useState for a message, but the message clears itself after a few seconds
export default function useTimedMessage(ms = 3000) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), ms);
    return () => clearTimeout(timer);
  }, [message, ms]);

  return [message, setMessage];
}