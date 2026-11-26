"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function AdminShortcut() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "c") {
        // Ne pas bloquer le copier-coller si du texte est sélectionné ou si l'utilisateur saisit dans un champ
        const activeTag = document.activeElement?.tagName.toLowerCase();
        const isTyping = activeTag === "input" || activeTag === "textarea" || activeTag === "select";
        const hasSelection = (window.getSelection()?.toString() || "").length > 0;

        if (!isTyping && !hasSelection && !pathname.startsWith("/dashboard")) {
          e.preventDefault();
          router.push("/dashboard");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router, pathname]);

  return null;
}
