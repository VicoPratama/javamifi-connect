"use client";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { api, messageOf } from "@/lib/api-client";

export function LogoutButton({ to = "/", ...props }: ButtonProps & { to?: string }) {
  const [busy, setBusy] = useState(false);
  return <Button variant="outline" {...props} loading={busy} onClick={async () => { setBusy(true); try { await api("/api/auth/logout", { method: "POST" }); window.location.assign(to); } catch (e) { toast.error(messageOf(e)); setBusy(false); } }}>{!busy && <LogOut className="size-4" />}Log out</Button>;
}
