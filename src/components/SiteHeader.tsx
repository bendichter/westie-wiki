import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { logout } from "@/lib/actions/auth";
import { SiteNav } from "./SiteNav";
import { SearchBar } from "./SearchBar";
import { VerifyEmailBanner } from "./VerifyEmailBanner";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="bg-ink text-paper">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-1 sm:gap-4 lg:gap-6 py-3 flex-wrap">
          <Link href="/" className="group shrink-0">
            <span className="font-display text-2xl lg:text-3xl font-bold tracking-tight">
              Westie<span className="text-spotlight">&nbsp;Wiki</span>
            </span>
            <div className="slot-line brand-track mt-0.5 transition-all" aria-hidden />
          </Link>

          <SiteNav showAdmin={isAdmin(user)} signedIn={!!user} />

          <div className="flex items-center gap-1 md:gap-3 ml-auto order-2 lg:order-3">
            <SearchBar />
            {user ? (
              <div className="flex items-center gap-3 text-sm font-display">
                {isAdmin(user) ? (
                  <Link
                    href="/admin/moderation"
                    className="hidden lg:inline text-spotlight/90 hover:text-spotlight hover:underline underline-offset-4"
                  >
                    Admin
                  </Link>
                ) : null}
                <Link
                  href="/profile"
                  className="max-w-24 truncate hidden sm:inline text-paper/90 hover:text-paper hover:underline underline-offset-4"
                >
                  {user.username}
                </Link>
                <form action={logout}>
                  <button
                    type="submit"
                    className="text-paper/80 hover:text-paper cursor-pointer"
                    title="Log out"
                  >
                    Log out
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm font-display">
                <Link
                  href="/login"
                  className="hidden lg:inline text-paper/90 hover:text-paper hover:underline underline-offset-4"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="bg-spotlight text-ink rounded-lg px-4 py-2 hover:bg-spotlight/90 font-bold"
                >
                  Join
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
      {user && user.emailVerifiedAt == null ? <VerifyEmailBanner /> : null}
    </header>
  );
}
