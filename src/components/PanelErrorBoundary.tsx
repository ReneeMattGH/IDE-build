import * as React from "react";
import { Component, type ReactNode } from "react";
import { toast } from "@/components/ui/sonner";

export class PanelErrorBoundary extends Component<{ fallback: ReactNode; children?: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    toast.error("UI crashed", { description: "Reload the page to recover." });
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}
