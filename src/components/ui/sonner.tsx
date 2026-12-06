"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4 text-white" />
        ),
        info: (
          <InfoIcon className="size-4 text-white" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 text-white" />
        ),
        error: (
          <OctagonXIcon className="size-4 text-white" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin text-white" />
        ),
      }}
      style={
        {
          "--normal-bg": "linear-gradient(135deg, #0099FF 0%, #0077CC 100%)",
          "--normal-text": "#ffffff",
          "--normal-border": "rgba(255, 255, 255, 0.22)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          title: "!text-white font-medium",
          description: "!text-white/90",
          icon: "!text-white",
          actionButton: "!bg-white !text-[#0077CC] hover:!bg-white/90",
          cancelButton: "!bg-white/15 !text-white hover:!bg-white/25",
          closeButton: "!bg-white/15 !text-white !border-white/25 hover:!bg-white/25",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
