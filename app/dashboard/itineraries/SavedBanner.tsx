"use client";

import { useEffect, useState } from "react";

export default function SavedBanner() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <p
      role="status"
      className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 border border-emerald-200 print:hidden"
    >
      Itinerary saved successfully.
    </p>
  );
}
