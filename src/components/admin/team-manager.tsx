"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { deleteTeamMemberAction, saveTeamMemberAction } from "@/app/(app)/admin/equipe/actions";
import { AdminEmptyState, PendingSpinner } from "@/components/admin/admin-ui";
import { initialsFromName } from "@/lib/format";
import { uploadAdminImage } from "@/lib/upload-client";

export interface AdminTeamRow {
  id: string;
  name: string;
  role_title: string;
  bio: string | null;
  initials: string | null;
  photo_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  instagram_url: string | null;
  display_order: number;
  is_active: boolean;
  tags: string[];
}

interface TeamManagerProps {
  members: AdminTeamRow[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  initialCreateOpen: boolean;
}

type PanelState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; member: AdminTeamRow };

export function TeamManager({
  members,
  canCreate,
  canUpdate,
  canDelete,
  initialCreateOpen,
}: TeamManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState(members);
  const [panel, setPanel] = useState<PanelState>(
    initialCreateOpen && canCreate ? { mode: "create" } : { mode: "closed" },
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setItems(members);
  }, [members]);

  const editing = panel.mode === "edit" ? panel.member : null;

  function resetPhoto(url: string | null) {
    setPhotoUrl(url);
    setPhotoError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openCreate() {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    resetPhoto(null);
    setPanel({ mode: "create" });
  }

  function openEdit(member: AdminTeamRow) {
    setMessage(null);
    setError(null);
    setFieldErrors({});
    setConfirmDeleteId(null);
    resetPhoto(member.photo_url);
    setPanel({ mode: "edit", member });
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    const result = await uploadAdminImage(file, "team");
    setPhotoBusy(false);
    if (result.ok) {
      setPhotoUrl(result.url);
    } else {
      setPhotoError(result.message);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await saveTeamMemberAction(null, formData);
      if (result.ok) {
        setMessage(result.message ?? "Membro salvo.");
        setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setError(result.message);
      }
    });
  }

  function handleDelete(id: string) {
    setMessage(null);
    setError(null);
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteTeamMemberAction(id);
      setDeletingId(null);
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== id));
        setConfirmDeleteId(null);
        setMessage(result.message ?? "Membro excluído.");
        if (panel.mode === "edit" && panel.member.id === id) setPanel({ mode: "closed" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-muted)]">
          {items.length === 1 ? "1 membro cadastrado" : `${items.length} membros cadastrados`} · exibidos em /adms por
          ordem de destaque
        </p>
        {canCreate ? (
          <button
            type="button"
            className="btn-cta-primary btn-sm"
            onClick={openCreate}
            disabled={panel.mode === "create"}
            aria-expanded={panel.mode === "create"}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Novo membro
          </button>
        ) : null}
      </div>

      <div aria-live="polite" className="flex flex-col gap-2">
        {message ? (
          <div className="ct-alert ct-alert-success flex items-start gap-2" role="status">
            <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}
        {error && Object.keys(fieldErrors).length === 0 ? (
          <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
            <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      {panel.mode !== "closed" ? (
        <section className="ct-card ct-card-pad" aria-labelledby="team-form-title">
          <h2 id="team-form-title" className="font-title text-base font-bold text-white">
            {editing ? "Editar membro da equipe" : "Novo membro da equipe"}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Membros sem foto usam as iniciais estilizadas. Fotos são otimizadas para WebP (≤ 150 KB) no Supabase Storage.
          </p>
          <form key={editing?.id ?? "new"} onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4" noValidate>
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <input type="hidden" name="photo_url" value={photoUrl ?? ""} />
            {error ? (
              <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
                <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="team-name" className="ct-label">Nome</label>
                <input id="team-name" name="name" type="text" required maxLength={100} defaultValue={editing?.name ?? ""} className="ct-input" aria-invalid={fieldErrors.name ? "true" : undefined} />
                {fieldErrors.name ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.name}</p> : null}
              </div>
              <div>
                <label htmlFor="team-role" className="ct-label">Cargo / função</label>
                <input id="team-role" name="role_title" type="text" required maxLength={100} defaultValue={editing?.role_title ?? ""} className="ct-input" placeholder="Coordenação, Moderação…" aria-invalid={fieldErrors.role_title ? "true" : undefined} />
                {fieldErrors.role_title ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.role_title}</p> : null}
              </div>
              <div>
                <label htmlFor="team-initials" className="ct-label">Iniciais <span className="font-normal text-[var(--text-subtle)]">(até 3 letras)</span></label>
                <input id="team-initials" name="initials" type="text" maxLength={3} defaultValue={editing?.initials ?? ""} className="ct-input uppercase" placeholder="AD" aria-invalid={fieldErrors.initials ? "true" : undefined} />
                {fieldErrors.initials ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.initials}</p> : null}
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label htmlFor="team-bio" className="ct-label">Biografia <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <textarea id="team-bio" name="bio" rows={3} maxLength={600} defaultValue={editing?.bio ?? ""} className="ct-textarea" aria-invalid={fieldErrors.bio ? "true" : undefined} />
                {fieldErrors.bio ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.bio}</p> : null}
              </div>
              <div>
                <label htmlFor="team-github" className="ct-label">GitHub <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="team-github" name="github_url" type="url" maxLength={500} defaultValue={editing?.github_url ?? ""} className="ct-input" placeholder="https://github.com/..." aria-invalid={fieldErrors.github_url ? "true" : undefined} />
                {fieldErrors.github_url ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.github_url}</p> : null}
              </div>
              <div>
                <label htmlFor="team-linkedin" className="ct-label">LinkedIn <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="team-linkedin" name="linkedin_url" type="url" maxLength={500} defaultValue={editing?.linkedin_url ?? ""} className="ct-input" placeholder="https://linkedin.com/in/..." aria-invalid={fieldErrors.linkedin_url ? "true" : undefined} />
                {fieldErrors.linkedin_url ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.linkedin_url}</p> : null}
              </div>
              <div>
                <label htmlFor="team-instagram" className="ct-label">Instagram <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></label>
                <input id="team-instagram" name="instagram_url" type="url" maxLength={500} defaultValue={editing?.instagram_url ?? ""} className="ct-input" placeholder="https://instagram.com/..." aria-invalid={fieldErrors.instagram_url ? "true" : undefined} />
                {fieldErrors.instagram_url ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.instagram_url}</p> : null}
              </div>
              <div>
                <label htmlFor="team-order" className="ct-label">Ordem de destaque</label>
                <input id="team-order" name="display_order" type="number" min={0} max={999} defaultValue={editing?.display_order ?? 0} className="ct-input" aria-invalid={fieldErrors.display_order ? "true" : undefined} />
                {fieldErrors.display_order ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.display_order}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="team-tags" className="ct-label">Tags / áreas <span className="font-normal text-[var(--text-subtle)]">(separadas por vírgula)</span></label>
                <input id="team-tags" name="tags" type="text" maxLength={300} defaultValue={editing?.tags.join(", ") ?? ""} className="ct-input" placeholder="Projetos, Eventos, Moderação" aria-invalid={fieldErrors.tags ? "true" : undefined} />
                {fieldErrors.tags ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.tags}</p> : null}
              </div>
            </div>

            <fieldset>
              <legend className="ct-label">Foto <span className="font-normal text-[var(--text-subtle)]">(opcional)</span></legend>
              <div className="mt-2 flex flex-wrap items-start gap-4">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl} alt="Pré-visualização da foto" className="h-20 w-20 rounded-full border border-[var(--border-subtle)] object-cover" />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-dashed border-[var(--border-subtle)] font-title text-lg font-bold text-[var(--text-muted)]">
                    {editing?.initials || initialsFromName(editing?.name ?? "?")}
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <input
                    ref={fileInputRef}
                    id="team-photo-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    disabled={photoBusy}
                    className="text-xs text-[var(--text-muted)] file:mr-2 file:rounded-lg file:border-0 file:bg-[var(--bg-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                  <p className="ct-help !mt-0">JPG, PNG ou WebP até 5 MB. Convertida para WebP (≤ 150 KB).</p>
                  {photoBusy ? (
                    <p className="text-xs text-[var(--brand-primary)]"><PendingSpinner /> Enviando foto…</p>
                  ) : null}
                  {photoError ? <p className="text-[0.8rem] text-red-300" role="alert">{photoError}</p> : null}
                  {photoUrl ? (
                    <button type="button" className="btn-ghost btn-sm self-start" onClick={() => resetPhoto(null)} disabled={photoBusy}>
                      <i className="bi bi-x-lg" aria-hidden="true" /> Remover foto (usar iniciais)
                    </button>
                  ) : null}
                </div>
              </div>
              {fieldErrors.photo_url ? <p className="mt-1 text-[0.8rem] text-red-300" role="alert">{fieldErrors.photo_url}</p> : null}
            </fieldset>

            <label className="ct-check">
              <input type="checkbox" name="is_active" defaultChecked={editing ? editing.is_active : true} />
              <span>Ativo (exibido em /adms e /inicio/adms)</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn-cta-primary btn-sm" disabled={isPending || photoBusy} aria-busy={isPending}>
                {isPending ? <PendingSpinner /> : <i className="bi bi-check2" aria-hidden="true" />}
                {isPending ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar membro"}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel({ mode: "closed" })} disabled={isPending}>
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {items.length === 0 ? (
        <AdminEmptyState icon="bi-people" title="Nenhum membro cadastrado" description="Cadastre a equipe para exibir em /adms." />
      ) : (
        <div className="ct-table-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Ordem</th>
                <th>Membro</th>
                <th>Tags</th>
                <th>Redes</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((member) => {
                const confirming = confirmDeleteId === member.id;
                const busy = isPending && deletingId === member.id;
                const socials = [
                  { url: member.github_url, icon: "bi-github", label: "GitHub" },
                  { url: member.linkedin_url, icon: "bi-linkedin", label: "LinkedIn" },
                  { url: member.instagram_url, icon: "bi-instagram", label: "Instagram" },
                ].filter((item) => Boolean(item.url));
                return (
                  <tr key={member.id}>
                    <td className="font-code text-xs text-[var(--text-subtle)]">{member.display_order}</td>
                    <td className="min-w-[220px]">
                      <div className="flex items-center gap-2.5">
                        {member.photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={member.photo_url} alt="" className="h-10 w-10 shrink-0 rounded-full border border-[var(--border-subtle)] object-cover" />
                        ) : (
                          <span className="adm-initials !h-10 !w-10 !text-xs">{member.initials || initialsFromName(member.name)}</span>
                        )}
                        <div>
                          <p className="font-semibold text-white">{member.name}</p>
                          <p className="text-xs text-[var(--text-muted)]">{member.role_title}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      {member.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {member.tags.map((tag) => (
                            <span key={tag} className="pill">{tag}</span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--text-subtle)]">—</span>
                      )}
                    </td>
                    <td>
                      {socials.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          {socials.map((social) => (
                            <a
                              key={social.label}
                              href={social.url ?? "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${social.label} de ${member.name}`}
                              className="text-[var(--brand-primary)] hover:opacity-80"
                            >
                              <i className={`bi ${social.icon}`} aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--text-subtle)]">—</span>
                      )}
                    </td>
                    <td>
                      <span className={member.is_active ? "pill pill-success" : "pill"}>{member.is_active ? "Ativo" : "Inativo"}</span>
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canUpdate ? (
                          <button type="button" className="btn-cta-secondary btn-sm" onClick={() => openEdit(member)} disabled={isPending}>
                            <i className="bi bi-pencil" aria-hidden="true" /> Editar
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button type="button" className="btn-danger btn-sm" onClick={() => setConfirmDeleteId(member.id)} disabled={busy || confirming} aria-expanded={confirming}>
                            <i className="bi bi-trash3" aria-hidden="true" /> Excluir
                          </button>
                        ) : null}
                      </div>
                      {confirming ? (
                        <div className="ct-alert ct-alert-warn mt-2 flex flex-col gap-2" role="group" aria-label="Confirmação de exclusão">
                          <span className="text-xs">Excluir “{member.name}” da equipe? A foto enviada também é removida do Storage.</span>
                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" className="btn-danger btn-sm" onClick={() => handleDelete(member.id)} disabled={busy} aria-busy={busy}>
                              {busy ? "Excluindo…" : "Confirmar exclusão"}
                            </button>
                            <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmDeleteId(null)} disabled={busy}>Cancelar</button>
                          </div>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
