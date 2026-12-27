"use server";

import { redirect } from "next/navigation";
import { signOutLocally } from "./session";

/** Logout manual: encerra a sessão local, limpa ct_last_activity e volta à home. */
export async function logoutAction(): Promise<void> {
  try {
    await signOutLocally();
  } catch (error) {
    console.error("[logout] falha ao encerrar sessão", error instanceof Error ? error.name : "erro");
  }
  redirect("/");
}
