"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, Lock, MailX, ShieldAlert } from "lucide-react";
import { Field } from "@/components/ui/field";
import { useWorkspaceStore } from "@/features/workspace/workspace-store";
import {
  findInvite, listWorkspaces, orgPeople, useSettingsStore, workspaceNameOf,
} from "@/features/settings/settings-store";
import { accessHeadline, emailDomain } from "@/features/settings/settings-types";
import { routeEmail, useAuthFlow } from "@/features/auth/auth-flow";
import { AuthButton, AuthCardHead, AuthLabel, AuthStage } from "@/features/auth/auth-stage";
import { cn } from "@/lib/cn";

/** After the code: wherever this email leads. */
export function useAuthNext() {
  const router = useRouter();
  const setAuthView = useWorkspaceStore((s) => s.setAuthView);
  return () => {
    const { email, inviteId, setRoute } = useAuthFlow.getState();
    const route = routeEmail(email, inviteId);
    setRoute(route);
    switch (route.path) {
      case "member":
        useSettingsStore.getState().signInAs(route.personId!);
        router.push("/");
        return;
      case "invite": setAuthView("details"); return;
      case "join": setAuthView("join"); return;
      case "pending": setAuthView("waiting"); return;
      case "new": setAuthView("start"); return;
      default: setAuthView("blocked");
    }
  };
}

/* ── New to SwishX: a name and a first workspace, then the app ────────── */

/** "maya.kapoor@…" → ["Maya", "Kapoor"]: a starting guess, always editable. */
function namesFromEmail(email: string): [string, string] {
  const parts = email.split("@")[0].split(/[._-]/).filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1));
  return [parts[0] ?? "", parts.slice(1).join(" ")];
}

/**
 * The least a new account needs before it can open: who you are and its
 * first workspace. No brand: one workspace holds products from any number of
 * brands. What it's for, the organisation's name, how you heard of us and a
 * plan are all asked inside the app, over the home page, so people are in
 * before they answer anything else. The organisation is named from the
 * email's domain until then. Based in the US by default.
 */
export function StartScreen() {
  const router = useRouter();
  const email = useAuthFlow((s) => s.email);
  const domain = emailDomain(email);
  const company = domain.split(".")[0].replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const [guessFirst, guessLast] = namesFromEmail(email);
  const [first, setFirst] = useState(guessFirst);
  const [last, setLast] = useState(guessLast);
  const [workspace, setWorkspace] = useState(company);
  const [agreed, setAgreed] = useState(false);
  const ready = !!first.trim() && !!last.trim() && workspace.trim().length >= 2 && agreed;

  const create = () => {
    if (!ready) return;
    /* A new, empty organisation and workspace, with whoever signed up as its admin. */
    useSettingsStore.getState().startNewAccount({
      firstName: first.trim(),
      lastName: last.trim(),
      email: email.trim(),
      orgName: company,
      workspaceName: workspace.trim(),
    });
    router.push("/");
  };

  return (
    <AuthStage
      eyebrow="Welcome"
      title="Almost there."
      accent="Then you're in."
      body={<>Your name shows on what you make, comment on and approve. A workspace holds your team and content for any number of brands; you can add more later.</>}
    >
      <AuthCardHead title="Create Your Account">
        Signing up as <b className="text-ink [overflow-wrap:anywhere]">{email}</b>.
      </AuthCardHead>
      <form onSubmit={(e) => { e.preventDefault(); create(); }} className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First Name" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" autoFocus />
          <Field label="Last Name" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" />
        </div>
        <Field
          label="Workspace Name"
          value={workspace}
          onChange={(e) => setWorkspace(e.target.value)}
          hint="A team or market, like US Marketing. It can hold products from any number of brands."
        />
        <div className="flex items-start gap-2.5 rounded-control border border-tint-line bg-tint px-3 py-2.5 text-label leading-snug text-ink-2">
          <Check className="mt-0.5 size-3.5 shrink-0 text-brand" />
          <span><b className="text-brand-deep">125+ US medical sources</b> already linked, including FDA, PubMed and ClinicalTrials.gov.</span>
        </div>
        <label className="flex cursor-pointer items-start gap-2.5 text-label leading-snug text-ink-3">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 accent-brand" />
          <span>I agree to the <a href="#" className="font-semibold text-brand">Terms</a> and <a href="#" className="font-semibold text-brand">Privacy Notice</a>.</span>
        </label>
        <AuthButton type="submit" disabled={!ready}>Create Account</AuthButton>
      </form>
    </AuthStage>
  );
}

/* ── Invited: the invite, then your details ────────────────────────────── */

function useInvite() {
  const inviteId = useAuthFlow((s) => s.inviteId ?? s.route.inviteId);
  const s = useSettingsStore();
  const found = inviteId ? findInvite(s, inviteId) : undefined;
  const inviter = found?.invite.invitedBy ? orgPeople(s).find((p) => p.id === found.invite.invitedBy) : orgPeople(s).find((p) => s.orgAdminIds.includes(p.id));
  return {
    found,
    inviterName: inviter?.name ?? "An admin",
    workspaceName: found ? workspaceNameOf(s, found.workspaceId) : "",
    orgName: s.orgName,
    agency: s.accountType === "agency",
  };
}

/** The invite link's landing page: who, where, and as what. Verifying comes next. */
export function InviteScreen() {
  const setAuthView = useWorkspaceStore((s) => s.setAuthView);
  const { setEmail } = useAuthFlow();
  const { found, inviterName, workspaceName, orgName, agency } = useInvite();

  if (!found) return <BlockedScreen />;
  const { invite } = found;
  const access = accessHeadline(invite.permissions);
  const where = workspaceName;

  return (
    <AuthStage
      eyebrow="You're invited"
      title={`Join ${where}`}
      accent="on SwishX Studio."
      body={`${inviterName} added you to ${orgName}'s ${workspaceName} workspace. Verify your email and you're in, with your role already set.`}
    >
      <AuthCardHead title={`Join ${where}`}>
        {inviterName} invited <b className="text-ink [overflow-wrap:anywhere]">{invite.email}</b>.
      </AuthCardHead>
      <dl className="mb-6 grid gap-2.5 rounded-control border border-hair bg-subtle p-3.5 text-body">
        <div className="flex justify-between gap-3"><dt className="text-ink-3">{agency ? "Agency" : "Organisation"}</dt><dd className="text-right font-semibold text-ink">{orgName}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-ink-3">Workspace</dt><dd className="text-right font-semibold text-ink">{workspaceName}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-ink-3">Role</dt><dd className="text-right font-semibold text-ink">{invite.role} · {invite.seniority}</dd></div>
        <div className="grid gap-1">
          <dt className="text-ink-3">You&apos;ll be able to</dt>
          <dd className="text-label text-ink-2">{access}</dd>
        </div>
      </dl>
      {invite.expired ? (
        <AuthButton onClick={() => { useAuthFlow.getState().setRoute({ path: "expired", inviteId: invite.id }); setAuthView("blocked"); }}>Continue</AuthButton>
      ) : (
        <AuthButton onClick={() => { setEmail(invite.email); setAuthView("otp"); }}>Accept and Verify Email</AuthButton>
      )}
      <AuthButton variant="secondary" onClick={() => setAuthView("signin")}>Not You? Sign In with Another Email</AuthButton>
    </AuthStage>
  );
}

/** Verified: your name, then straight in with the invited role. */
export function DetailsScreen() {
  const router = useRouter();
  const email = useAuthFlow((s) => s.email);
  const { found, workspaceName } = useInvite();
  const [guessFirst, guessLast] = namesFromEmail(email);
  const [first, setFirst] = useState(guessFirst);
  const [last, setLast] = useState(guessLast);
  const [title, setTitle] = useState("");
  const [agreed, setAgreed] = useState(false);

  if (!found) return <BlockedScreen />;

  const join = () => {
    if (useSettingsStore.getState().acceptInvite(found.invite.id, `${first.trim()} ${last.trim()}`.trim())) {
      useAuthFlow.getState().setInviteId(undefined);
      router.push("/");
    }
  };

  return (
    <AuthStage
      eyebrow="Almost in"
      title="Tell us"
      accent="who you are."
      body="Your name shows on what you make, comment on and approve. Your role and permissions were set by whoever invited you."
    >
      <AuthCardHead title="Your Details">Joining {workspaceName} as {found.invite.role}.</AuthCardHead>
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First Name" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" autoFocus />
          <Field label="Last Name" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" />
        </div>
        <Field label="Job Title (Optional)" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brand Manager" />
        <Field label="Work Email" value={email} readOnly hint="Verified" />
        <label className="flex cursor-pointer items-start gap-2.5 text-label leading-snug text-ink-3">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 accent-brand" />
          <span>I agree to the <a href="#" className="font-semibold text-brand">Terms</a> and <a href="#" className="font-semibold text-brand">Privacy Notice</a>.</span>
        </label>
        <AuthButton onClick={join} disabled={!first.trim() || !last.trim() || !agreed}>Join {workspaceName}</AuthButton>
      </div>
    </AuthStage>
  );
}

/* ── Colleague, not invited: ask to join, then wait ────────────────────── */

export function JoinScreen() {
  const setAuthView = useWorkspaceStore((s) => s.setAuthView);
  const email = useAuthFlow((s) => s.email);
  const s = useSettingsStore();
  const workspaces = listWorkspaces(s).filter((w) => !w.archived);

  const local = email.split("@")[0].split(/[._-]/).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
  const [workspaceId, setWorkspaceId] = useState(workspaces[0]?.id ?? "");
  const [name, setName] = useState(local);
  const [note, setNote] = useState("");

  const send = () => {
    s.requestToJoin(workspaceId, name, email, note);
    setAuthView("waiting");
  };

  return (
    <AuthStage
      eyebrow={`${s.orgName} is on SwishX Studio`}
      title="Your team"
      accent="is already here."
      body={`People with an @${emailDomain(email)} email work in ${s.orgName}'s workspaces. Nobody has invited you yet, so ask the admins of the one you need. They choose your role when they approve.`}
    >
      <AuthCardHead title="Ask to Join">Your request goes to that workspace&apos;s admins.</AuthCardHead>
      <div className="grid gap-4">
        <div>
          <AuthLabel>Workspace</AuthLabel>
          <div className="grid gap-2" role="radiogroup" aria-label="Workspace">
            {workspaces.map((w) => (
              <button
                key={w.id}
                type="button"
                role="radio"
                aria-checked={workspaceId === w.id}
                onClick={() => setWorkspaceId(w.id)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-control border px-3.5 py-2.5 text-left transition-colors",
                  workspaceId === w.id ? "border-brand bg-tint" : "border-hair-2 bg-card hover:border-ink-4"
                )}
              >
                <span className="text-body font-semibold text-ink">{w.name}</span>
                <span className="text-caption text-ink-4">{w.memberCount} people</span>
              </button>
            ))}
          </div>
        </div>
        <Field label="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
        <Field multiline rows={2} label="Note to the Admins (Optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="I'm joining the EU brand team as a medical writer." />
        <AuthButton onClick={send} disabled={!workspaceId || name.trim().length < 2}>Send Request</AuthButton>
        <AuthButton variant="secondary" className="mt-0" onClick={() => setAuthView("signin")}>Use a Different Email</AuthButton>
      </div>
    </AuthStage>
  );
}

export function WaitingScreen() {
  const setAuthView = useWorkspaceStore((s) => s.setAuthView);
  const email = useAuthFlow((s) => s.email);
  const s = useSettingsStore();
  const all = [{ id: s.workspaceId, list: s.joinRequests }, ...Object.entries(s.stash).map(([id, w]) => ({ id, list: w.joinRequests }))];
  const where = all.find((w) => w.list.some((r) => r.email.toLowerCase() === email.toLowerCase()));
  const workspace = where ? workspaceNameOf(s, where.id) : "the workspace";

  return (
    <AuthStage eyebrow="Request sent" title="Sit tight." accent="An admin decides." body="Admins approve requests from Settings → Team, and choose your role as they do. You'll get an email the moment they do, and the same sign-in takes you straight in.">
      <div className="mb-5 grid size-12 place-items-center rounded-full bg-tint text-brand"><Clock className="size-6" /></div>
      <AuthCardHead title="Waiting for Approval">
        We sent your request to the admins of <b className="text-ink">{workspace}</b>. We&apos;ll email <b className="text-ink [overflow-wrap:anywhere]">{email}</b> when it&apos;s approved.
      </AuthCardHead>
      <div className="mb-6 flex items-start gap-2 rounded-control border border-hair bg-subtle px-3 py-2.5 text-label leading-snug text-ink-3">
        <Check className="mt-0.5 size-3.5 shrink-0 text-ok" />
        Nothing else to do. Close this tab if you like.
      </div>
      <AuthButton variant="secondary" className="mt-0" onClick={() => setAuthView("signin")}>Back to Sign In</AuthButton>
    </AuthStage>
  );
}

/* ── Can't get in ──────────────────────────────────────────────────────── */

export function BlockedScreen() {
  const setAuthView = useWorkspaceStore((s) => s.setAuthView);
  const { email, route, setEmail, setRoute } = useAuthFlow();
  const s = useSettingsStore();
  const found = route.inviteId ? findInvite(s, route.inviteId) : undefined;
  const [asked, setAsked] = useState(false);

  const content = (() => {
    if (route.path === "wrong-email" && found) {
      return {
        Icon: MailX,
        title: "This Invite Is for Someone Else",
        body: <>It was sent to <b className="text-ink">{found.invite.email}</b>, and you signed in as <b className="text-ink">{email}</b>. Sign in with the invited address, or ask for an invite to yours.</>,
        actions: (
          <>
            <AuthButton onClick={() => { setEmail(found.invite.email); setRoute({ path: "invite", inviteId: found.invite.id }); setAuthView("otp"); }}>Sign In as {found.invite.email.split("@")[0]}</AuthButton>
            <AuthButton variant="secondary" onClick={() => { useAuthFlow.getState().setInviteId(undefined); setAuthView("signin"); }}>Use a Different Email</AuthButton>
          </>
        ),
      };
    }
    if (route.path === "expired" && found) {
      return {
        Icon: Clock,
        title: "This Invite Has Expired",
        body: <>Invite links last 14 days. The admins of <b className="text-ink">{workspaceNameOf(s, found.workspaceId)}</b> can send you a fresh one.</>,
        actions: asked ? (
          <div className="flex items-start gap-2 rounded-control border border-ok-line bg-ok-bg px-3 py-2.5 text-label text-ok"><Check className="mt-0.5 size-3.5 shrink-0" /> Asked. You&apos;ll get a new link by email.</div>
        ) : (
          <AuthButton onClick={() => { s.requestInviteResend(found.invite.id); setAsked(true); }}>Ask for a New Invite</AuthButton>
        ),
      };
    }
    /* An invite link whose invite is gone (revoked, or already used). */
    const inviteGone = route.path === "invite" || !!route.reason?.startsWith("This invite");
    return {
      Icon: inviteGone ? ShieldAlert : Lock,
      title: inviteGone ? "This Invite Isn't Valid" : "You Can't Sign In Right Now",
      body: <>{inviteGone ? "This invite is no longer valid. It may have been revoked or already used." : route.reason ?? "Your access was removed."} Ask an admin in your company to add you again.</>,
      actions: <AuthButton variant="secondary" className="mt-0" onClick={() => { useAuthFlow.getState().setInviteId(undefined); setAuthView("signin"); }}>Back to Sign In</AuthButton>,
    };
  })();

  const { Icon } = content;
  return (
    <AuthStage eyebrow="Access" title="Not quite" accent="yet." body="Access to SwishX Studio comes from your company's admins: by invite, or by approving a request to join.">
      <div className="mb-5 grid size-12 place-items-center rounded-full bg-warn-bg text-warn"><Icon className="size-6" /></div>
      <AuthCardHead title={content.title}>{content.body}</AuthCardHead>
      {content.actions}
    </AuthStage>
  );
}
