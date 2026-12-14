"use client";

import type { FormEvent, ReactElement } from "react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  STORE_BRAND_TONE_LABELS,
  STORE_BRAND_TONES,
  storeProfileInputSchema,
  type BrandToneOption,
  type StoreProfileFormInput,
} from "@/lib/validations/store-profile";
import type { StoreProfileItem } from "@/types/dashboard";

interface StoreProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProfile: StoreProfileItem | null;
  onSubmitProfile: (
    values: StoreProfileFormInput,
    editingId: string | null,
  ) => void;
}

interface StoreProfileFormFieldsProps {
  editingProfile: StoreProfileItem | null;
  onClose: () => void;
  onSubmitProfile: (
    values: StoreProfileFormInput,
    editingId: string | null,
  ) => void;
}

function StoreProfileFormFields({
  editingProfile,
  onClose,
  onSubmitProfile,
}: StoreProfileFormFieldsProps): ReactElement {
  const [name, setName] = useState<string>(editingProfile?.name ?? "");
  const [storeUrl, setStoreUrl] = useState<string>(
    editingProfile?.storeUrl ?? "",
  );
  const [brandTone, setBrandTone] = useState<BrandToneOption>(
    editingProfile?.brandTone ?? "professional",
  );
  const [targetAudience, setTargetAudience] = useState<string>(
    editingProfile?.targetAudience ?? "",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const rawValues: StoreProfileFormInput = {
      name,
      storeUrl,
      brandTone,
      targetAudience,
    };

    const parsed = storeProfileInputSchema.safeParse(rawValues);
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Please check your store details.",
      );
      return;
    }

    setErrorMessage(null);
    onSubmitProfile(
      {
        name: parsed.data.name,
        storeUrl: parsed.data.storeUrl,
        brandTone: parsed.data.brandTone,
        targetAudience: parsed.data.targetAudience ?? "",
      },
      editingProfile?.id ?? null,
    );
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="store-name">Store name</Label>
        <Input
          id="store-name"
          name="name"
          placeholder="Nordic Brew Coffee"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={80}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="store-url">Shopify store URL</Label>
        <Input
          id="store-url"
          name="storeUrl"
          placeholder="https://nordicbrew.myshopify.com"
          value={storeUrl}
          onChange={(event) => setStoreUrl(event.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Brand tone</Label>
        <div
          role="radiogroup"
          aria-label="Brand tone"
          className="grid grid-cols-2 gap-2"
        >
          {STORE_BRAND_TONES.map((tone) => {
            const isSelected = brandTone === tone;
            return (
              <Button
                key={tone}
                type="button"
                variant={isSelected ? "default" : "outline"}
                size="sm"
                aria-pressed={isSelected}
                onClick={() => setBrandTone(tone)}
                className="justify-center"
              >
                {STORE_BRAND_TONE_LABELS[tone]}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="store-audience">Target audience (optional)</Label>
        <Textarea
          id="store-audience"
          name="targetAudience"
          placeholder="Specialty coffee enthusiasts looking for single-origin beans and pour-over gear."
          value={targetAudience}
          onChange={(event) => setTargetAudience(event.target.value)}
          rows={3}
          maxLength={300}
        />
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {errorMessage}
        </p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          {editingProfile ? "Save changes" : "Add store"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function StoreProfileDialog({
  open,
  onOpenChange,
  editingProfile,
  onSubmitProfile,
}: StoreProfileDialogProps): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingProfile ? "Edit store profile" : "Add store profile"}
          </DialogTitle>
          <DialogDescription>
            Save your Shopify store details and brand voice so AI diagnostics
            tailor recommendations automatically.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <StoreProfileFormFields
            key={editingProfile?.id ?? "create-store"}
            editingProfile={editingProfile}
            onClose={() => onOpenChange(false)}
            onSubmitProfile={onSubmitProfile}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
