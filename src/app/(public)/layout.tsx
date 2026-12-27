import { PublicFooter } from "@/components/public/public-footer";
import { PublicNavbar } from "@/components/public/public-navbar";
import { getOptionalActiveProfile } from "@/lib/auth/session";
import { getActiveChannels } from "@/lib/data/public";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // Navbar: apenas os 3 primeiros canais ativos; qualquer falha de dados cai no fallback [].
  const [channels, profile] = await Promise.all([getActiveChannels(3), getOptionalActiveProfile()]);

  return (
    <>
      <PublicNavbar
        channels={channels.map((channel) => ({
          id: channel.id,
          name: channel.name,
          url: channel.url,
          icon: channel.icon,
        }))}
        account={profile ? { href: "/inicio", label: "Minha área" } : null}
      />
      <main id="conteudo" className="page-enter">
        {children}
      </main>
      <PublicFooter />
    </>
  );
}
