import { useEffect } from "react";
import { useLocation } from "wouter";
import { authClient } from "../lib/auth";

export function useRequireAuth() {
  const { data: session, isPending } = authClient.useSession();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isPending && !session?.user) {
      navigate("/sign-in");
    }
  }, [session, isPending, navigate]);

  return { session, isPending, user: session?.user ?? null };
}

export function useRedirectIfAuthed() {
  const { data: session, isPending } = authClient.useSession();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isPending && session?.user) {
      navigate("/");
    }
  }, [session, isPending, navigate]);

  return { session, isPending };
}
