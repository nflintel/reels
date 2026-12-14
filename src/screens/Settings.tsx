import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AuthError, isToken } from '../api/client'
import { BUNDLED_KEY } from '../lib/env'
import { REGIONS, useSettings, verifyCredential } from '../lib/settings'

type Status = 'idle' | 'checking' | 'ok' | 'rejected' | 'error'

export default function Settings() {
  const { credential, region, setCredential, setRegion, resetToBundled } = useSettings()
  const [draft, setDraft] = useState(credential)
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const client = useQueryClient()
  const detected = isToken(draft.trim())

  async function save() {
    const value = draft.trim()
    if (!value) {
      setStatus('rejected')
      setMessage('Enter a v3 API key or v4 read access token.')
      return
    }
    setStatus('checking')
    setMessage('')
    try {
      await verifyCredential(value)
      setCredential(value)
      setStatus('ok')
      setMessage('Credential verified against TMDB and stored locally.')
      void client.invalidateQueries()
    } catch (err) {
      if (err instanceof AuthError) {
        setStatus('rejected')
        setMessage('TMDB rejected this credential (401). It was not saved.')
      } else {
        setStatus('error')
        setMessage(err instanceof Error ? err.message : 'Verification failed.')
      }
    }
  }

  return (
    <div className="max-w-[560px] py-6 pb-12">
      <h1 className="mb-1.5 text-xl">Settings</h1>
      <p className="mb-5 text-[11.5px] leading-relaxed text-[#6b7280]">
        Reel talks to TMDB directly from this browser. The credential stays in local storage
        and is never sent anywhere else.
      </p>

      <div className="field mb-3.5">
        <label htmlFor="cred">TMDB v3 API key or v4 read access token</label>
        <input
          id="cred"
          className="font-mono"
          type="text"
          spellCheck={false}
          autoComplete="off"
          placeholder="32-char key or eyJhbGciOi…"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            setStatus('idle')
          }}
        />
        <p className="mt-1.5 text-[11.5px] text-[#6b7280]">
          Detected:{' '}
          <b className="text-ink">{detected ? 'v4 bearer token' : 'v3 query key'}</b> — sent as{' '}
          {detected ? 'an Authorization header' : '?api_key='}.
        </p>
      </div>

      <div className="field mb-3.5">
        <label htmlFor="region">Default region</label>
        <select id="region" value={region} onChange={(e) => setRegion(e.target.value)}>
          {REGIONS.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name} ({r.code})
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[11.5px] text-[#6b7280]">
          Drives availability, provider lists and deep links.
        </p>
      </div>

      {status === 'rejected' ? (
        <div className="note-err my-3.5">
          <b>Credential rejected.</b> {message}
        </div>
      ) : null}
      {status === 'ok' ? <div className="note-ok my-3.5">{message}</div> : null}
      {status === 'error' ? <div className="note-warn my-3.5">{message}</div> : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          onClick={save}
          disabled={status === 'checking'}
        >
          {status === 'checking' ? 'Verifying…' : 'Verify and save'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            resetToBundled()
            setDraft(BUNDLED_KEY)
            setStatus('ok')
            setMessage('Reset to the bundled key.')
            void client.invalidateQueries()
          }}
        >
          Use bundled key
        </button>
      </div>

      <div className="note-box mt-7">
        <h4 className="mb-1.5 text-sm text-ink">Getting a credential</h4>
        <p className="text-[11.5px]">
          Create a free TMDB account, open Settings → API, and copy either the v3 API key or
          the v4 read access token. Requests time out at 12 seconds; 429s trigger an
          automatic backoff.
        </p>
      </div>
    </div>
  )
}
