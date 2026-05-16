import { useState, type MouseEvent } from "react";
import {
  isResourceEmbeddable,
  RESOURCES,
  SECTION_LABELS,
  type Resource,
  type ResourceSection,
} from "../resources";
import type { ResolvedResourceState } from "../useResolvedResourceUrls";

export type FrameStatus = "loading" | "loaded" | "error";

interface ResourceSidebarProps {
  activeId: string;
  frameStatuses: Record<string, FrameStatus>;
  onSelect: (id: string) => void;
  getExternalUrl: (resource: Resource) => string;
  resolvedUrls: Record<string, ResolvedResourceState>;
}

const SECTION_ORDER: ResourceSection[] = [
  "weather",
  "snow",
  "air",
  "routeResearch",
];

function resourcesBySection(): Map<ResourceSection, Resource[]> {
  const map = new Map<ResourceSection, Resource[]>();
  for (const section of SECTION_ORDER) {
    map.set(
      section,
      RESOURCES.filter((r) => r.section === section),
    );
  }
  return map;
}

function NewTabIndicator() {
  return (
    <span className="resource-new-tab-indicator" aria-hidden="true">
      ↗
    </span>
  );
}

function ClipboardIcon() {
  return (
    <svg
      className="resource-copy-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="resource-copy-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      return document.execCommand("copy");
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

function CopyUrlButton({ url, label }: { url: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleClick = async (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const ok = await copyTextToClipboard(url);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      className={`resource-copy-btn${copied ? " copied" : ""}`}
      onClick={handleClick}
      aria-label={copied ? "Copied link" : `Copy link for ${label}`}
      title={copied ? "Copied!" : "Copy link"}
    >
      {copied ? <CheckIcon /> : <ClipboardIcon />}
    </button>
  );
}

export function ResourceSidebar({
  activeId,
  frameStatuses,
  onSelect,
  getExternalUrl,
  resolvedUrls,
}: ResourceSidebarProps) {
  const grouped = resourcesBySection();

  return (
    <nav className="resource-sidebar" aria-label="Planning resources">
      {SECTION_ORDER.map((section) => (
        <section key={section} className="sidebar-section">
          <h2 className="section-heading">{SECTION_LABELS[section]}</h2>
          <ul className="resource-list">
            {(grouped.get(section) ?? []).map((resource) => {
              const pageUrl = getExternalUrl(resource);

              if (!isResourceEmbeddable(resource)) {
                const resolveState = resolvedUrls[resource.id];
                const isResolving = resolveState?.status === "loading";

                return (
                  <li key={resource.id} className="resource-row">
                    <a
                      href={pageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="resource-main"
                      title={resource.description}
                    >
                      <span className="resource-main-body">
                        <span className="resource-title-row">
                          <span className="resource-label">{resource.label}</span>
                          <NewTabIndicator />
                        </span>
                        {isResolving && (
                          <span className="status-badge loading">
                            Loading URL
                          </span>
                        )}
                      </span>
                    </a>
                    <CopyUrlButton url={pageUrl} label={resource.label} />
                  </li>
                );
              }

              const status = frameStatuses[resource.id] ?? "loading";

              return (
                <li key={resource.id} className="resource-row">
                  <button
                    type="button"
                    className={`resource-main${activeId === resource.id ? " active" : ""}`}
                    onClick={() => onSelect(resource.id)}
                    aria-current={activeId === resource.id ? "true" : undefined}
                    title={resource.description}
                  >
                    <span className="resource-label">{resource.label}</span>
                    {status === "loading" && (
                      <span className="status-badge loading">Loading</span>
                    )}
                    {status === "error" && (
                      <span className="status-badge error">Blocked</span>
                    )}
                  </button>
                  <CopyUrlButton url={pageUrl} label={resource.label} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}
