"use client";

import type { ReactElement } from "react";
import { useOptimistic, useState, useTransition } from "react";
import {
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Store,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  createStoreProfileAction,
  deleteStoreProfileAction,
  updateStoreProfileAction,
} from "@/actions/store-profiles";
import { StoreProfileDialog } from "@/app/dashboard/_components/store-profile-dialog";
import { useI18n } from "@/components/shared/i18n-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { StoreProfileFormInput } from "@/lib/validations/store-profile";
import type { StoreProfileItem } from "@/types/dashboard";

type OptimisticStoreAction =
  | { type: "add"; profile: StoreProfileItem }
  | { type: "update"; profile: StoreProfileItem }
  | { type: "delete"; id: string };

function storeProfilesReducer(
  state: StoreProfileItem[],
  action: OptimisticStoreAction,
): StoreProfileItem[] {
  switch (action.type) {
    case "add":
      return [action.profile, ...state];
    case "update":
      return state.map((item) =>
        item.id === action.profile.id ? action.profile : item,
      );
    case "delete":
      return state.filter((item) => item.id !== action.id);
  }
}

interface StoreProfilesPanelProps {
  initialProfiles: StoreProfileItem[];
}

export function StoreProfilesPanel({
  initialProfiles,
}: StoreProfilesPanelProps): ReactElement {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [editingProfile, setEditingProfile] =
    useState<StoreProfileItem | null>(null);
  const [, startTransition] = useTransition();
  const [optimisticProfiles, applyOptimistic] = useOptimistic<
    StoreProfileItem[],
    OptimisticStoreAction
  >(initialProfiles, storeProfilesReducer);

  function handleOpenCreate(): void {
    setEditingProfile(null);
    setDialogOpen(true);
  }

  function handleOpenEdit(profile: StoreProfileItem): void {
    setEditingProfile(profile);
    setDialogOpen(true);
  }

  function handleSubmitProfile(
    values: StoreProfileFormInput,
    editingId: string | null,
  ): void {
    const tone = values.brandTone ?? "professional";
    const audience =
      values.targetAudience && values.targetAudience.trim().length > 0
        ? values.targetAudience.trim()
        : null;

    if (editingId) {
      startTransition(async () => {
        applyOptimistic({
          type: "update",
          profile: {
            id: editingId,
            name: values.name,
            storeUrl: values.storeUrl,
            brandTone: tone,
            targetAudience: audience,
            updatedAt: new Date().toISOString(),
            pending: true,
          },
        });

        const result = await updateStoreProfileAction({
          id: editingId,
          ...values,
        });

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        toast.success(`${t.stores.toastUpdated}: "${result.data.name}"`);
      });
      return;
    }

    const tempId = `optimistic-${crypto.randomUUID()}`;
    startTransition(async () => {
      applyOptimistic({
        type: "add",
        profile: {
          id: tempId,
          name: values.name,
          storeUrl: values.storeUrl,
          brandTone: tone,
          targetAudience: audience,
          updatedAt: new Date().toISOString(),
          pending: true,
        },
      });

      const result = await createStoreProfileAction(values);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(`${t.stores.toastAdded}: "${result.data.name}"`);
    });
  }

  function handleDelete(profile: StoreProfileItem): void {
    startTransition(async () => {
      applyOptimistic({ type: "delete", id: profile.id });

      const result = await deleteStoreProfileAction(profile.id);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(`${t.stores.toastDeleted}: "${profile.name}"`);
    });
  }

  return (
    <>
      <Card>
        <CardHeader className="border-b border-border/70">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Store className="size-4" />
            </div>
            <div className="flex flex-col gap-0.5">
              <CardTitle>{t.stores.title}</CardTitle>
              <CardDescription>{t.stores.description}</CardDescription>
            </div>
          </div>
          <CardAction>
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="size-4" />
              <span>{t.stores.addStore}</span>
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="pt-1">
          {optimisticProfiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Store className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">
                  {t.stores.emptyTitle}
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {t.stores.emptyDescription}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={handleOpenCreate}>
                <Plus className="size-4" />
                <span>{t.stores.addFirstStore}</span>
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {optimisticProfiles.map((profile) => (
                <div
                  key={profile.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-background/60 p-4 transition-opacity data-[pending=true]:opacity-70"
                  data-pending={profile.pending ? "true" : "false"}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-medium text-foreground">
                            {profile.name}
                          </h3>
                          {profile.pending ? (
                            <Badge variant="secondary">
                              <Loader2 className="size-3 animate-spin" />
                              {t.common.saving}
                            </Badge>
                          ) : null}
                        </div>
                        <a
                          href={profile.storeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-fit max-w-full items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground hover:underline"
                        >
                          <span className="truncate">{profile.storeUrl}</span>
                          <ExternalLink className="size-3 shrink-0" />
                        </a>
                      </div>

                      <Badge variant="outline">
                        {t.stores.brandTones[profile.brandTone]}
                      </Badge>
                    </div>

                    {profile.targetAudience ? (
                      <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {profile.targetAudience}
                      </p>
                    ) : (
                      <p className="text-xs italic text-muted-foreground/75">
                        {t.stores.noAudienceNote}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1 border-t border-border/60 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={Boolean(profile.pending)}
                      onClick={() => handleOpenEdit(profile)}
                    >
                      <Pencil className="size-3" />
                      <span>{t.common.edit}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={Boolean(profile.pending)}
                      onClick={() => handleDelete(profile)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3" />
                      <span>{t.common.delete}</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <StoreProfileDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingProfile={editingProfile}
        onSubmitProfile={handleSubmitProfile}
      />
    </>
  );
}
