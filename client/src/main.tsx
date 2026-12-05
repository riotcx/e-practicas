import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((reg) => {
        // Si ya hay un worker esperando
        if (reg.waiting) {
          window.dispatchEvent(
            new CustomEvent("workos-sw-update", { detail: reg.waiting })
          );
        }

        // Detectar si se encuentra una nueva actualización
        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener("statechange", () => {
              if (
                newWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                window.dispatchEvent(
                  new CustomEvent("workos-sw-update", { detail: newWorker })
                );
              }
            });
          }
        });

        // Comprobar actualizaciones periódicamente cada 30 minutos y al recuperar foco
        setInterval(() => {
          reg.update().catch(() => {});
        }, 30 * 60 * 1000);

        window.addEventListener("focus", () => {
          reg.update().catch(() => {});
        });
      })
      .catch((err) => {
        console.warn("[Work OS PWA] Error registrando Service Worker:", err);
      });

    // Recargar limpiamente cuando el nuevo worker toma el control tras SKIP_WAITING
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
