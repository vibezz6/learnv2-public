import { CheckCircle2, Circle, Clock, Lock, type LucideIcon } from "lucide-react";

export type SkillNodeStatus = "locked" | "available" | "completed" | "coming_soon";

export interface SkillNodeStatusMeta {
  label: string;
  icon: LucideIcon;
  nodeClass: string;
  dotClass: string;
  iconClass: string;
  textClass: string;
  tagTone: "success" | "accent" | "muted" | "warning";
}

export function statusMeta(status: SkillNodeStatus): SkillNodeStatusMeta {
  switch (status) {
    case "completed":
      return {
        label: "Done",
        icon: CheckCircle2,
        nodeClass:
          "border-[var(--success-border)] bg-[var(--bg-panel)] hover:border-[var(--success)]",
        dotClass: "bg-[var(--success)]",
        iconClass: "text-[var(--success)]",
        textClass: "text-[var(--text-heading)]",
        tagTone: "success",
      };
    case "available":
      return {
        label: "Open",
        icon: Circle,
        nodeClass:
          "border-[var(--accent-border)] bg-[var(--bg-panel)] hover:border-[var(--accent)]",
        dotClass: "bg-[var(--accent)]",
        iconClass: "text-[var(--accent)]",
        textClass: "text-[var(--text-heading)]",
        tagTone: "accent",
      };
    case "coming_soon":
      return {
        label: "Coming soon",
        icon: Clock,
        nodeClass: "border-[var(--rule)] bg-[var(--bg-sunken)] opacity-80",
        dotClass: "border border-dashed border-[var(--rule-strong)] bg-[var(--bg-panel)]",
        iconClass: "text-[var(--text-subtle)]",
        textClass: "text-[var(--text-muted)]",
        tagTone: "warning",
      };
    default:
      return {
        label: "Locked",
        icon: Lock,
        nodeClass: "border-[var(--rule)] bg-[var(--bg-sunken)] opacity-70",
        dotClass: "border border-[var(--rule-strong)] bg-[var(--bg-panel)]",
        iconClass: "text-[var(--text-subtle)]",
        textClass: "text-[var(--text-muted)]",
        tagTone: "muted",
      };
  }
}

export function isNodeNavDisabled(status: SkillNodeStatus): boolean {
  return status === "locked" || status === "coming_soon";
}
