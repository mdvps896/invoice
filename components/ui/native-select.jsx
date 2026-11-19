import * as React from "react";
import { cn } from "@/lib/utils";

// Styled native <select>: same API as a normal select (onChange, value, <option> children),
// so it can replace plain selects anywhere without changing the surrounding code.
export const NativeSelect = React.forwardRef(function NativeSelect({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        "flex w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-red-500",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
