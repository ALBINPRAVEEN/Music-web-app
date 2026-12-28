import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App/>);
// Retire the previous Create React App service worker on this origin.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => {
    for (const registration of registrations) {
      if (registration.scope === new URL("/", location.origin).href) registration.unregister();
    }
  }).catch(() => {});
}
