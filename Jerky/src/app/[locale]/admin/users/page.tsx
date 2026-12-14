import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/AdminPage";
import { generateUserPassword, setUserBan } from "@/features/admin/user-actions";
import { listAdminUsers, listGeneratedPasswords } from "@/features/admin/queries";
import { getSession } from "@/features/auth/session";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.terminal.users };
}

/** Generated passwords are shown to the admin for 3 minutes after a reset. */
function freshPasswords(items: { key: string; value: string; updatedAt: Date }[]) {
  const now = Date.now();
  return items.reduce<Record<string, string>>((acc, item) => {
    const id = item.key.slice("password:".length);
    if (now - item.updatedAt.getTime() < 3 * 60 * 1000) acc[id] = item.value;
    return acc;
  }, {});
}

export default async function AdminUsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; password?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const [users, passwords, session] = await Promise.all([listAdminUsers(), listGeneratedPasswords(), getSession()]);
  const copy = dict.admin.terminal.user;
  const fresh = freshPasswords(passwords);

  return (
    <AdminPage title={dict.admin.terminal.users} lede={copy.lede}>
      {query.error === "self" ? <p className="text-sm text-danger">{copy.self}</p> : null}
      {query.error === "unknown" ? <p className="text-sm text-danger">{dict.auth.errors.failed}</p> : null}
      {query.password ? (
        <p className="mt-2 text-sm text-linen">
          {copy.passwordNote}
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-linen/55">
            <tr>
              <th className="py-2 pr-4 font-medium">{dict.auth.name}</th>
              <th className="py-2 pr-4 font-medium">{dict.auth.email}</th>
              <th className="py-2 pr-4 font-medium">{copy.role}</th>
              <th className="py-2 pr-4 font-medium">{dict.admin.status}</th>
              <th className="py-2 pr-4 font-medium">{copy.reason}</th>
              <th className="py-2 font-medium">{copy.password}</th>
            </tr>
          </thead>
          <tbody className="rise-rows">
            {users.map((user) => (
              <tr key={user.id} className="border-t border-linen/10 align-top">
                <td className="py-3 pr-4">{user.name}</td>
                <td className="py-3 pr-4">{user.email}</td>
                <td className="py-3 pr-4">{user.role === "ADMIN" ? dict.admin.terminal.role : dict.account.customer}</td>
                <td className="py-3 pr-4">
                  <span className={user.banned ? "text-danger" : "text-linen"}>{user.banned ? copy.banned : copy.active}</span>
                  {user.banned && user.banReason ? <span className="mt-1 block text-xs text-linen/55">{user.banReason}</span> : null}
                </td>
                <td className="py-3 pr-4">
                  {session?.id === user.id ? (
                    <span className="text-xs text-linen/55">{copy.self}</span>
                  ) : (
                    <form action={setUserBan} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={user.id} />
                      <input type="hidden" name="banned" value={user.banned ? "0" : "1"} />
                      {user.banned ? null : (
                        <input
                          name="reason"
                          maxLength={500}
                          placeholder={copy.reasonExample}
                          aria-label={copy.reason}
                          className="w-56 rounded-lg border border-linen/10 bg-graphite px-2 py-2 text-sm placeholder:text-linen/55"
                        />
                      )}
                      <button
                        type="submit"
                        className={`rounded-lg px-3 py-2 text-sm font-medium ${
                          user.banned ? "border border-linen/15" : "bg-linen text-graphite"
                        }`}
                      >
                        {user.banned ? copy.unban : copy.ban}
                      </button>
                    </form>
                  )}
                </td>
                <td className="py-3">
                  {fresh[user.id] ? (
                    <p className="text-sm text-linen tracking-wide">{fresh[user.id]}</p>
                  ) : session?.id === user.id || user.role === "ADMIN" ? (
                    <span className="text-xs text-linen/55">{copy.self}</span>
                  ) : (
                    <form action={generateUserPassword} className="flex items-center gap-2">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={user.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-linen/15 px-3 py-2 text-sm font-medium"
                      >
                        {copy.passwordGenerate}
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPage>
  );
}
