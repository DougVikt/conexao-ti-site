import Image from "next/image";
import Link from "next/link";

interface UserIdentityProps {
  fullName: string;
  avatarUrl: string;
}

/**
 * Identidade do usuário na topbar: avatar + nome no canto superior esquerdo,
 * mesmo markup para os 3 perfis, sem etiqueta de cargo. Link para
 * Configurações → aba Perfil.
 */
export function UserIdentity({ fullName, avatarUrl }: UserIdentityProps) {
  return (
    <Link
      href="/inicio/configuracoes?aba=perfil"
      className="user-identity"
      aria-label={`${fullName} — abrir configurações de perfil`}
      title={fullName}
    >
      <Image
        src={avatarUrl || "/avatares/generico.png"}
        alt=""
        width={36}
        height={36}
        className="user-identity__avatar"
        sizes="36px"
      />
      <span className="user-identity__name">{fullName}</span>
    </Link>
  );
}
