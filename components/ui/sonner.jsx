"use client";
// Toast notifications: render <Toaster /> once in the layout, then `import { toast } from "sonner"`
import { Toaster as SonnerToaster } from "sonner";

export function Toaster(props) {
  return <SonnerToaster position="top-right" richColors closeButton {...props} />;
}
