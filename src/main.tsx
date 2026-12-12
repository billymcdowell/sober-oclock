import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { Toaster } from "@/components/ui/sonner"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <Toaster
      theme="dark"
      position="bottom-center"
      // Above the tab bar.
      offset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
      mobileOffset={{ bottom: "calc(6rem + env(safe-area-inset-bottom))" }}
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          title: "text-base!",
          description: "text-base! text-muted-foreground!",
          actionButton: "h-11! px-4! text-base! rounded-lg! touch-manipulation",
        },
      }}
    />
  </StrictMode>,
)
