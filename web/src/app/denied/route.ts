import { type NextRequest, NextResponse } from "next/server";
import { DENIALS, type Denial, isLocalPath } from "@/lib/access";
import { setFlash } from "@/lib/flash";
import { getCurrentUser, getSession } from "@/lib/session";

// Where pages send visitors they've turned away (see deny() in lib/access).
// A page can't set cookies while it renders; this can.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const reason = params.get("reason") ?? "";
  const denial = DENIALS[(reason in DENIALS ? reason : "not-yours") as Denial];
  const from = params.get("from");

  if (await getCurrentUser()) {
    await setFlash({ notice: denial.denied });
    const referer = request.headers.get("referer");
    const back = referer && new URL(referer).origin === request.nextUrl.origin ? new URL(referer) : null;
    const target = back && back.pathname !== from ? back.pathname + back.search : "/";
    return NextResponse.redirect(new URL(target, request.url), 303);
  }

  if (reason === "login") await setFlash({ alert: denial.login });
  else await setFlash({ notice: denial.login });
  if (isLocalPath(from)) {
    const session = await getSession();
    session.afterLogin = from;
    await session.save();
  }
  return NextResponse.redirect(new URL("/users/sign_in", request.url), 303);
}
