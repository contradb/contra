"use server";

import { redirect } from "next/navigation";
import { setFlash } from "@/lib/flash";
import { getSession } from "@/lib/session";

export async function logout(): Promise<void> {
  const session = await getSession();
  session.destroy();
  await setFlash({ notice: "Signed out successfully." });
  redirect("/");
}
