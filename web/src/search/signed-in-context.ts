import { createContext } from "react"

/** Who is looking at the search page: nobody, an ordinary user, or an admin. */
export type SignedIn = "admin" | "user" | null

const SignedInContext = createContext<SignedIn>(null)

export default SignedInContext
