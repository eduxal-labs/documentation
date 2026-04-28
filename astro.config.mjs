import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [
    starlight({
      title: "Eduxal Developer Docs",
      description: "Developer documentation for the Eduxal platform",
      sidebar: [
        {
          label: "Architecture",
          items: [
            { label: "Overview", slug: "architecture" },
            { label: "System Overview", slug: "architecture/system-overview" },
            {
              label: "Authentication Architecture",
              slug: "architecture/authentication",
            },
          ],
        },
        {
          label: "Services",
          items: [
            { label: "Services", slug: "services" },
            {
              label: "Authentication",
              items: [
                { label: "Overview", slug: "services/authentication" },
                {
                  label: "Authentication Flows",
                  slug: "services/authentication/authentication-flows",
                },
                {
                  label: "Token Lifecycle",
                  slug: "services/authentication/token-lifecycle",
                },
                { label: "API Reference", slug: "services/authentication/api" },
                {
                  label: "User Endpoints",
                  slug: "services/authentication/user-endpoints",
                },
                {
                  label: "Session Endpoints",
                  slug: "services/authentication/session-endpoints",
                },
                {
                  label: "Account Deletion",
                  slug: "services/authentication/account-deletion",
                },
                {
                  label: "Error Reference",
                  slug: "services/authentication/error-reference",
                },
                {
                  label: "Integration Guide",
                  slug: "services/authentication/integration-guide",
                },
              ],
            },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "Glossary", slug: "reference/glossary" },
            { label: "Status Codes", slug: "reference/status-codes" },
            { label: "Auth Conventions", slug: "reference/auth-conventions" },
          ],
        },
        {
          label: "Guides",
          items: [
            { label: "Guides", slug: "guides" },
            { label: "Sign In a User", slug: "guides/sign-in" },
            {
              label: "Handle Token Refresh",
              slug: "guides/handle-token-refresh",
            },
          ],
        },
      ],
      defaultLocale: "root",
      locales: {
        root: {
          label: "English",
          lang: "en",
        },
      },
    }),
  ],
});
