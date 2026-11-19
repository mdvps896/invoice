"use client";
// Form building blocks on top of react-hook-form (use with zod via @hookform/resolvers/zod)
import * as React from "react";
import { Controller, FormProvider, useFormContext } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Form = FormProvider;

const FormFieldContext = React.createContext({});
const FormItemContext = React.createContext({});

export function FormField(props) {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  );
}

export function useFormField() {
  const { name } = React.useContext(FormFieldContext);
  const { id } = React.useContext(FormItemContext);
  const { getFieldState, formState } = useFormContext();
  const state = getFieldState(name, formState);
  return {
    id,
    name,
    formItemId: `${id}-item`,
    formMessageId: `${id}-message`,
    ...state,
  };
}

export function FormItem({ className, ...props }) {
  const id = React.useId();
  return (
    <FormItemContext.Provider value={{ id }}>
      <div className={cn("space-y-1.5", className)} {...props} />
    </FormItemContext.Provider>
  );
}

export function FormLabel({ className, ...props }) {
  const { error, formItemId } = useFormField();
  return <Label htmlFor={formItemId} className={cn(error && "text-red-600", className)} {...props} />;
}

// Wrap the actual input; it receives the right id / aria attributes
export function FormControl({ children }) {
  const { error, formItemId, formMessageId } = useFormField();
  return React.cloneElement(children, {
    id: formItemId,
    "aria-invalid": !!error,
    "aria-describedby": error ? formMessageId : undefined,
  });
}

export function FormMessage({ className, children, ...props }) {
  const { error, formMessageId } = useFormField();
  const body = error ? String(error.message ?? "") : children;
  if (!body) return null;
  return (
    <p id={formMessageId} className={cn("text-xs font-medium text-red-600", className)} {...props}>
      {body}
    </p>
  );
}
