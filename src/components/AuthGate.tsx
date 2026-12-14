import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AuthError, NoCredentialError } from '../api/client'

export default function AuthGate({
  error,
  children,
}: {
  error: Error | null
  children: ReactNode
}) {
  if (error instanceof NoCredentialError) {
    return (
      <div className="note-box my-4">
        <h4 className="mb-1.5 text-sm text-ink">Add a TMDB credential</h4>
        <p>Reel reads live data from TMDB. Add your key or token to start browsing.</p>
        <div className="flex flex-wrap gap-2 pt-3.5">
          <Link className="btn btn-primary" to="/settings">
            Open settings
          </Link>
        </div>
      </div>
    )
  }

  if (error instanceof AuthError) {
    return (
      <div className="note-err my-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <span>
          <b>Credential rejected.</b> TMDB returned 401 — the key or token on file is invalid.
        </span>
        <Link className="btn" to="/settings">
          Fix credential
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
