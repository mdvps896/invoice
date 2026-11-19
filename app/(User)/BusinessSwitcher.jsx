'use client';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { createPortal } from 'react-dom';
import { Building2, Check, ChevronDown, Loader2, Plus } from 'lucide-react';
import {
  Button,
  Input,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(100, 'Name is too long'),
});

// Remembered so the name doesn't flicker when the header re-renders
let remembered = null;

export default function BusinessSwitcher() {
  const [data, setData] = useState(remembered);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // Name shown in the full-screen "switching" overlay (null = hidden)
  const [switchingTo, setSwitchingTo] = useState(null);

  const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: '' } });

  useEffect(() => {
    let cancelled = false;
    fetch('/api/businesses')
      .then((r) => r.json())
      .then((d) => {
        if (cancelled || !d.businesses) return;
        remembered = d;
        setData(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const active = data?.businesses?.find((b) => b._id === data.activeId);

  // Full reload after a switch so nothing from the other business stays on screen
  // The overlay stays visible for at least 2 seconds
  const goToDashboard = async (startedAt) => {
    remembered = null;
    const wait = Math.max(0, 2000 - (Date.now() - startedAt));
    await new Promise((r) => setTimeout(r, wait));
    window.location.href = '/dashboard';
  };

  const switchTo = async (id) => {
    if (busy || id === data.activeId) return;
    const startedAt = Date.now();
    setBusy(true);
    setSwitchingTo(data.businesses.find((b) => b._id === id)?.name || 'business');
    try {
      const res = await fetch('/api/businesses/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error();
      await goToDashboard(startedAt);
    } catch {
      toast.error('Could not switch business');
      setSwitchingTo(null);
      setBusy(false);
    }
  };

  const onCreate = async (values) => {
    const startedAt = Date.now();
    setBusy(true);
    setSwitchingTo(values.name.trim());
    setDialogOpen(false);
    try {
      const res = await fetch('/api/businesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: values.name }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || 'Could not create business');
      }
      await goToDashboard(startedAt);
    } catch (e) {
      toast.error(e.message);
      setSwitchingTo(null);
      setBusy(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="max-w-[14rem] sm:max-w-xs" disabled={busy}>
            <Building2 className="h-4 w-4 shrink-0 text-blue-700" />
            <span className="truncate">{active?.name || 'Loading…'}</span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>Switch business</DropdownMenuLabel>
          {data?.businesses?.map((b) => (
            <DropdownMenuItem key={b._id} onSelect={() => switchTo(b._id)} className="justify-between">
              <span className="truncate">{b.name}</span>
              {b._id === data.activeId && <Check className="h-4 w-4 text-blue-700" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setDialogOpen(true)} className="text-blue-700">
            <Plus className="h-4 w-4" /> Add new business
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {switchingTo &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-black/40 backdrop-blur-sm"
          >
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/95 px-10 py-8 shadow-2xl">
              <Loader2 className="h-10 w-10 animate-spin text-blue-700" />
              <p className="text-base font-semibold text-gray-800">Switching business…</p>
              <p className="max-w-xs truncate text-sm text-gray-500">{switchingTo}</p>
            </div>
          </div>,
          document.body
        )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) form.reset();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add new business</DialogTitle>
            <DialogDescription>
              It starts empty, with its own customers, services, invoices and settings.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onCreate)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. My Second Business" autoFocus {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? 'Creating…' : 'Create & switch'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
