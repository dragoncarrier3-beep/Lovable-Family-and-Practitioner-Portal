import * as React from "react";
import { toast } from "sonner";
import { Ban, Mail, MailPlus, MoreHorizontal, RotateCcw, Search, ShieldCheck, ShieldAlert, Smartphone, UserCog } from "lucide-react";
import type { Role, User } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { changeRole, inviteUser, setUserStatus } from "@/store/actions";
import { orgName } from "@/store/selectors";
import { PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "@/components/ui/primitives";
import { Callout, RoleBadge, ROLE_STYLE, StatusBadge, Table, Td, Th } from "./adminKit";

const TFA: Record<User["twoFactor"], string> = { app: "Authenticator app", sms: "SMS code", email: "Email code", pending: "Not set up yet" };

export function UsersRoles() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [q, setQ] = React.useState("");
  const [role, setRole] = React.useState<"all" | Role>("all");
  const [org, setOrg] = React.useState("all");
  const [pending, setPending] = React.useState<{ user: User; role: Role } | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);

  const list = s.users.filter(
    (u) => (role === "all" || u.role === role) && (org === "all" || u.orgId === org || (org === "none" && !u.orgId)) && `${u.name} ${u.email} ${u.title}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="People"
        title="Users & roles"
        subtitle="Invite practitioners, change roles and remove access. Every change is recorded in the audit log."
        actions={<Button onClick={() => setInviteOpen(true)}><MailPlus /> Invite practitioner</Button>}
      />

      <Callout icon={<ShieldCheck />} tone="teal">
        <b>Public sign-up always creates a parent.</b> There is no role selector anywhere a parent can reach, and a database rule stops anyone changing the role on their own profile — only an admin can, from this screen.
      </Callout>

      <div className="mb-4 flex flex-col gap-2 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, email or title" className="pl-9" />
        </div>
        <Select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="md:w-44">
          <option value="all">All roles</option>
          <option value="parent">Parents</option>
          <option value="practitioner">Practitioners</option>
          <option value="admin">Admins</option>
        </Select>
        <Select value={org} onChange={(e) => setOrg(e.target.value)} className="md:w-64">
          <option value="all">All organisations</option>
          {s.organisations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          <option value="none">PLECS-wide (admin)</option>
        </Select>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<UserCog />} title="No people match" />
      ) : (
        <Table minWidth={860}>
          <thead>
            <tr><Th>Person</Th><Th>Role</Th><Th>Organisation</Th><Th>Title</Th><Th>Two-factor</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id} className="transition hover:bg-brand-cream/40">
                <Td>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={u.name} color={ROLE_STYLE[u.role].color} size={30} />
                    <div className="min-w-0">
                      <div className="font-medium text-ink">{u.name}{u.id === actor.id && <span className="ml-1.5 text-[11px] text-ink-faint">(you)</span>}</div>
                      <div className="text-[11.5px] text-ink-faint">{u.email}</div>
                    </div>
                  </div>
                </Td>
                <Td><RoleBadge role={u.role} /></Td>
                <Td className="text-ink-soft">{u.orgId ? orgName(s, u.orgId) : "PLECS-wide"}</Td>
                <Td className="text-ink-soft">{u.title}</Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-soft">
                    {u.twoFactor === "pending" ? <ShieldAlert className="h-3.5 w-3.5 text-[#9A6E00]" /> : u.twoFactor === "app" ? <Smartphone className="h-3.5 w-3.5 text-[#0B8A6B]" /> : <Mail className="h-3.5 w-3.5 text-[#0B8A6B]" />}
                    {TFA[u.twoFactor]}
                  </span>
                </Td>
                <Td><StatusBadge status={u.status} /></Td>
                <Td className="text-right">
                  <Dropdown>
                    <DropdownTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${u.name}`} disabled={u.id === actor.id}><MoreHorizontal /></Button>
                    </DropdownTrigger>
                    <DropdownContent>
                      <DropdownLabel>Change role</DropdownLabel>
                      {(["parent", "practitioner", "admin"] as Role[]).filter((r) => r !== u.role).map((r) => (
                        <DropdownItem key={r} onSelect={() => setPending({ user: u, role: r })}>
                          <UserCog className="h-4 w-4 text-ink-faint" /> Make {ROLE_STYLE[r].label.toLowerCase()}
                        </DropdownItem>
                      ))}
                      <DropdownSeparator />
                      {u.status === "removed" ? (
                        <DropdownItem onSelect={() => { setUserStatus(actor, u.id, "active"); toast.success(`${u.name}'s access restored`); }}>
                          <RotateCcw className="h-4 w-4 text-ink-faint" /> Restore access
                        </DropdownItem>
                      ) : (
                        <DropdownItem onSelect={() => { setUserStatus(actor, u.id, "removed"); toast(`${u.name}'s access removed`, { description: "Effective immediately — active sessions are signed out." }); }} className="text-[#B0136C]">
                          <Ban className="h-4 w-4" /> Remove access now
                        </DropdownItem>
                      )}
                    </DropdownContent>
                  </Dropdown>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent>
          {pending && (
            <>
              <DialogHeader
                icon={<span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-purple/10 text-[#8A1DB3]"><UserCog className="h-5 w-5" /></span>}
                title={`Make ${pending.user.name} ${ROLE_STYLE[pending.role].label.toLowerCase() === "admin" ? "an admin" : `a ${ROLE_STYLE[pending.role].label.toLowerCase()}`}?`}
                description="Roles decide what someone can see. Please double-check before continuing."
              />
              <DialogBody className="space-y-3 text-[13px] text-ink-soft">
                <div className="flex items-center gap-2 rounded-xl bg-brand-cream px-3 py-2.5">
                  <RoleBadge role={pending.user.role} /> <span>→</span> <RoleBadge role={pending.role} />
                </div>
                <ul className="list-disc space-y-1 pl-5">
                  <li>This change is recorded in the audit log with your name and the time.</li>
                  <li>In production it is enforced at the database level — only an admin's session can change a role, and nobody can change their own.</li>
                  {pending.role === "admin" && <li>Admins can see every family in every organisation.</li>}
                </ul>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
                <Button
                  onClick={() => {
                    changeRole(actor, pending.user.id, pending.role);
                    toast.success("Role changed", { description: `${pending.user.name} is now ${ROLE_STYLE[pending.role].label.toLowerCase()}. Logged in the audit trail.` });
                    setPending(null);
                  }}
                >
                  Change role
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  );
}

function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = useDemo();
  const actor = useCurrentUser();
  const [form, setForm] = React.useState({ name: "", email: "", orgId: s.organisations[0].id, title: "Parent coach" });
  const valid = form.name.trim() && /\S+@\S+\.\S+/.test(form.email);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent wide>
        <DialogHeader title="Invite a practitioner" description="They'll set a password and two-step sign-in when they accept." />
        <DialogBody>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <Field label="First name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Olivia" /></Field>
              <Field label="Work email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" /></Field>
              <Field label="Organisation">
                <Select value={form.orgId} onChange={(e) => setForm({ ...form, orgId: e.target.value })}>
                  {s.organisations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </Select>
              </Field>
              <Field label="Title">
                <Select value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}>
                  {["Parent coach", "Nutrition practitioner", "Education practitioner", "Movement practitioner", "Sensory practitioner", "Cognition practitioner"].map((t) => <option key={t}>{t}</option>)}
                </Select>
              </Field>
            </div>
            <div>
              <div className="label-eyebrow mb-2">Email preview</div>
              <div className="overflow-hidden rounded-2xl border border-black/10 bg-white text-[13px]">
                <div className="border-b border-black/5 bg-brand-cream/60 px-4 py-2.5 text-[12px] text-ink-faint">
                  <div><b className="text-ink-soft">Subject:</b> You've been invited to the PLECS portal</div>
                  <div><b className="text-ink-soft">To:</b> {form.email || "name@example.com"}</div>
                </div>
                <div className="space-y-3 px-4 py-4 text-ink-soft">
                  <p>Hi {form.name || "there"},</p>
                  <p>You've been invited to join the PLECS practitioner portal. Use the button below to accept and set up your secure sign-in.</p>
                  <span className="inline-block rounded-xl bg-brand-dark px-4 py-2 text-[12px] font-medium text-white">Accept invitation</span>
                  <p className="text-[11.5px] text-ink-faint">This link expires in 7 days. If you weren't expecting this, you can ignore it.</p>
                </div>
              </div>
              <p className="mt-2 text-[11.5px] text-ink-faint">No family names or health details ever appear in emails.</p>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!valid}
            onClick={() => {
              inviteUser(actor, { name: form.name.trim(), email: form.email.trim(), orgId: form.orgId, title: form.title });
              toast.success("Invitation ready", { description: "Simulated in this demo — no email is sent." });
              setForm({ ...form, name: "", email: "" });
              onOpenChange(false);
            }}
          >
            <MailPlus /> Send invitation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
