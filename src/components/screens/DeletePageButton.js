"use client";
// DeletePageButton — the trash affordance on a dashboard page card. A client
// island so it can confirm before destroying a page, then refresh the list.
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { deletePage } from "@/app/dashboard/actions";

export default function DeletePageButton({ slug, title }) {
  const [pending, start] = useTransition();
  const router = useRouter();

  const onClick = () => {
    const ok = window.confirm(
      `Delete “${title || slug}”?\n\nThis removes the page and its public /p/${slug} URL. This can’t be undone.`
    );
    if (!ok) return;
    start(async () => {
      await deletePage(slug);
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      className="bx-pagecard__act bx-pagecard__act--danger"
      title="Delete page"
      aria-label={`Delete ${title || slug}`}
      onClick={onClick}
      disabled={pending}
    >
      <Icon.trash />
    </button>
  );
}
