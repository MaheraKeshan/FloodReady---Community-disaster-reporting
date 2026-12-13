import { FormEvent, useState } from 'react';
import { ArrowLeft, LoaderCircle, LockKeyhole, MapPinned, ShieldCheck } from 'lucide-react';
import { getApiErrorMessage, loginAdmin } from '../api';
import type { AdminUser } from '../types';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';

export default function AdminLogin({ onSignedIn }: { onSignedIn: (user: AdminUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      onSignedIn(await loginAdmin(email, password));
      setPassword('');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Sign-in failed. Check the account configuration.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="bg-primary text-primary-foreground relative hidden flex-col justify-between p-12 lg:flex">
        <div className="flex items-center gap-3 text-lg font-semibold">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15">
            <MapPinned className="size-5" />
          </span>
          FloodReady
        </div>
        <div className="max-w-md space-y-4">
          <h1 className="text-4xl leading-tight font-semibold">Ready when it matters.</h1>
          <p className="text-primary-foreground/80 text-base">
            Review community reports and coordinate relief requests with care. Nothing is shown
            publicly until a moderator has checked it.
          </p>
        </div>
        <p className="text-primary-foreground/70 text-xs">
          Community-submitted information. Not an official warning service.
        </p>
      </section>
      <section className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="text-primary mb-2 flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-4" /> Moderator sign in
            </div>
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in with your administrator account.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="admin-email">Email address</Label>
                <Input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="admin-password">Password</Label>
                <Input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" size="lg" disabled={busy} className="w-full">
                {busy ? (
                  <>
                    <LoaderCircle className="animate-spin" /> Signing in…
                  </>
                ) : (
                  'Sign in'
                )}
              </Button>
              <p className="text-muted-foreground flex items-center justify-center gap-1.5 text-xs">
                <LockKeyhole className="size-3.5" /> For administrators only
              </p>
              <a
                href="/"
                className="text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 text-sm"
              >
                <ArrowLeft className="size-4" /> Back to home
              </a>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
