# Documentation Project Tasks

This file is the working task list for building the public developer documentation site for Eduxal in the separate `documentation` repository.

The goal is to produce a polished, scalable documentation portal for:

- system architecture and design
- Authentication service documentation
- future HTTP API documentation
- future AWS IoT / MQTT documentation
- future service and integration guides

This task list is intentionally detailed so the work can be executed in phases.

---

## 0. Project Goals

### Primary goals
- [ ] Create a public documentation site hosted at `docs.eduxal.com`
- [ ] Keep implementation details out of public docs
- [ ] Make the docs useful for frontend, backend, and integration engineers
- [ ] Establish a structure that supports multiple services and protocols
- [x] Fully migrate and improve the Authentication documentation first

### Secondary goals
- [ ] Add architecture/design documentation with diagrams
- [ ] Make the docs visually polished and easy to navigate
- [ ] Create a maintainable content structure for future services
- [ ] Prepare for future MQTT / AWS IoT documentation
- [ ] Make the docs easy to review and update in Git

---

## 1. Repository Foundation

### 1.1 Repository setup
- [ ] Confirm the `documentation` repository is the canonical public docs repo
- [ ] Add a clear `README.md` explaining the purpose of the repo
- [ ] Define contribution expectations for docs updates
- [ ] Decide branch strategy for docs changes
- [ ] Decide whether preview deployments will be used for pull requests

### 1.2 Initial directory structure
- [x] Create a stable top-level structure for docs content
- [x] Keep architecture docs separate from service docs
- [x] Keep editable diagram source files separate from exported assets
- [x] Keep archived migration source material separate from published docs

### Recommended structure
- [x] `docs/` for published content (`src/content/docs/`)
- [x] `docs/architecture/` for system design pages
- [x] `docs/services/` for service-specific docs
- [x] `docs/reference/` for shared conventions
- [x] `docs/guides/` for task-based guides
- [ ] `docs/assets/` or `public/` for published images and diagrams
- [x] `source/drawio/` for editable `.drawio` files
- [x] `archive/` for migrated source material such as old HTML docs

---

## 2. Documentation Framework Decision

### 2.1 Choose the docs stack
- [x] Decide whether to use Astro + Starlight
- [x] Confirm that the chosen stack supports:
  - [x] markdown-first authoring
  - [x] custom navigation
  - [x] diagrams and images
  - [x] code blocks
  - [x] search
  - [x] future multi-service growth
  - [x] Cloudflare Pages deployment

### 2.2 If Astro + Starlight is chosen
- [x] Initialize the project
- [x] Configure the docs content directory
- [x] Configure site title and metadata
- [x] Configure sidebar/navigation
- [ ] Configure logo/branding
- [x] Configure syntax highlighting
- [x] Configure dark mode behavior
- [ ] Configure social metadata if desired

### 2.3 Deployment readiness
- [x] Ensure the site builds statically
- [x] Ensure the output is compatible with Cloudflare Pages
- [x] Confirm local development workflow
- [x] Confirm production build workflow

---

## 3. Site Information Architecture

### 3.1 Home page
- [x] Make the default route a true landing page
- [x] Ensure the home page is not overloaded with architecture details
- [x] Use the home page to orient users and route them to the right section

### Home page should include
- [x] short description of Eduxal developer documentation
- [x] quick links to major sections
- [x] links to architecture docs
- [x] links to service docs
- [x] links to Authentication docs
- [x] links to future protocol/integration docs
- [x] "Start here" guidance for new developers

### 3.2 Architecture section
- [x] Create a dedicated architecture landing page
- [x] Keep system design separate from service API reference pages
- [x] Add pages for high-level system understanding

### Architecture section should eventually include
- [x] system overview
- [x] service boundaries
- [x] trust boundaries
- [x] authentication architecture
- [ ] device / MQTT architecture
- [ ] integration architecture
- [ ] sequence diagrams
- [ ] component diagrams

### 3.3 Services section
- [x] Create a services landing page
- [x] Add Authentication as the first documented service
- [ ] Leave room for future services such as:
  - [ ] users
  - [ ] notifications
  - [ ] payments
  - [ ] IoT/device services
  - [ ] analytics or telemetry services

### 3.4 Guides section
- [x] Create a guides section for task-based documentation
- [ ] Use guides for workflows that span multiple endpoints or protocols

### 3.5 Reference section
- [x] Create a shared reference section
- [ ] Use it for conventions that apply across services

---

## 4. Branding and UX

### 4.1 Visual identity
- [ ] Add Eduxal branding to the docs site
- [ ] Add logo assets if available
- [ ] Choose a clean color palette
- [ ] Ensure the docs feel like part of the Eduxal product ecosystem

### 4.2 Navigation quality
- [ ] Make top-level navigation intuitive
- [ ] Keep sidebar structure shallow enough to browse easily
- [ ] Avoid giant monolithic pages where possible
- [ ] Ensure users can quickly find:
  - [ ] architecture docs
  - [ ] auth docs
  - [ ] guides
  - [ ] reference material

### 4.3 Readability
- [ ] Keep pages scannable
- [ ] Use headings consistently
- [ ] Use callouts for warnings and notes
- [ ] Use tables only where they improve clarity
- [ ] Prefer smaller focused pages over one giant page

### 4.4 Search
- [ ] Enable site search
- [ ] Ensure page titles and headings are search-friendly
- [ ] Use consistent terminology across pages

---

## 5. Authentication Documentation Migration

### 5.1 Migration strategy
- [x] Use the existing public-safe auth HTML docs as source material
- [x] Do not keep the auth docs as one giant page long-term
- [x] Split the content into smaller markdown pages
- [x] Preserve useful client-facing detail
- [x] Remove or avoid internal implementation leakage

### 5.2 Archive source material
- [x] Keep the original migrated auth HTML in `archive/`
- [x] Treat it as source material, not the final published format

### 5.3 Authentication section structure
Create the Authentication docs under something like:

- [x] `src/content/docs/services/authentication/index.md`
- [x] `src/content/docs/services/authentication/overview.md`
- [x] `src/content/docs/services/authentication/authentication-flows.md`
- [x] `src/content/docs/services/authentication/token-lifecycle.md`
- [ ] `src/content/docs/services/authentication/api-reference.md` (placeholder — full content pending)
- [x] `src/content/docs/services/authentication/user-endpoints.md`
- [x] `src/content/docs/services/authentication/session-endpoints.md`
- [x] `src/content/docs/services/authentication/account-deletion.md`
- [x] `src/content/docs/services/authentication/error-reference.md`
- [x] `src/content/docs/services/authentication/integration-guide.md`

### 5.4 Authentication landing page
- [x] Add a service summary
- [x] Explain what the Authentication service is responsible for
- [x] Link to all auth subpages
- [x] Include quick links for common tasks

### 5.5 Authentication overview page
- [x] Explain the purpose of the service
- [x] Explain supported auth model at a high level
- [x] Explain verification-code-based flows
- [x] Explain token categories at a public-safe level
- [x] Explain where auth fits into the wider system

### 5.6 Authentication flows page
Document these flows clearly:
- [x] new user registration
- [x] returning user login
- [x] token refresh
- [x] phone number change
- [x] account deletion

For each flow:
- [x] add step-by-step explanation
- [x] add request sequence
- [x] add expected responses
- [x] add frontend handling guidance
- [ ] add diagrams where useful

### 5.7 Token lifecycle page
- [x] Document access token purpose
- [x] Document refresh token purpose
- [x] Document setup token purpose
- [x] Document token TTLs
- [x] Document where tokens are used
- [x] Document refresh behavior
- [x] Document when clients should re-authenticate
- [x] Document how clients should store/replace tokens at a high level

### 5.8 API reference page
- [x] Add grouped endpoint reference for auth endpoints
- [x] Keep request/response examples
- [x] Keep auth requirements
- [x] Keep status codes
- [x] Keep client-relevant timing details
- [x] Remove internal implementation details

### 5.9 User endpoints page
Document:
- [x] `GET /user`
- [x] `PATCH /user/rename`
- [x] `POST /user/change-phone`
- [x] `PATCH /user/confirm-change-phone`
- [x] `DELETE /user`
- [x] `PATCH /user/confirm-delete`

### 5.10 Session endpoints page
Document:
- [x] `GET /sessions`
- [x] `DELETE /sessions/{id}`

### 5.11 Account deletion page
- [x] Explain the two-step deletion flow
- [x] Explain that deletion is confirmed by OTP
- [x] Explain what the client should do after success
- [x] Explain that local credentials should be cleared
- [x] Explain retry behavior at a client level

### 5.12 Error reference page
- [x] Create a dedicated auth error reference
- [x] Keep public-facing error messages
- [x] Explain what each error means to the client
- [x] Explain what the client should do next
- [x] Avoid internal enum/framework/storage details unless intentionally public

### 5.13 Integration guide page
- [x] Add frontend integration guidance
- [x] Explain login flow handling
- [x] Explain token refresh handling
- [x] Explain logout/session revocation handling
- [x] Explain phone change flow handling
- [x] Explain account deletion flow handling
- [x] Explain common client-side pitfalls

---

## 6. Authentication Content Quality Checklist

### 6.1 Keep these details
- [x] token types
- [x] token TTLs
- [x] verification code TTL
- [x] resend cooldown windows
- [x] auth requirements per endpoint
- [x] request/response shapes
- [x] client handling guidance
- [x] status codes
- [x] public error messages

### 6.2 Avoid these details
- [x] database/storage technology names
- [x] framework/runtime names
- [x] internal serializer annotations
- [x] internal enum names unless intentionally public
- [x] internal token format details unless intentionally public
- [x] internal operation ordering unless it affects client behavior
- [x] internal cleanup mechanisms unless client-visible
- [x] implementation-specific failure causes that do not help integrators

### 6.3 Consistency checks
- [x] use consistent token naming
- [x] use consistent auth badge wording
- [x] use consistent error wording
- [x] use consistent placeholder values
- [x] use consistent endpoint formatting
- [x] use consistent terminology for identifiers and timestamps

---

## 7. Architecture and Diagram Work

### 7.1 Diagram workflow
- [ ] Keep editable `.drawio` files in `source/drawio/`
- [ ] Export `.svg` files for publishing
- [ ] Store published `.svg` files in the docs tree
- [ ] Reference diagrams from markdown pages
- [ ] Add explanatory text under each diagram

### 7.2 Initial architecture diagrams to create
- [ ] system context diagram
- [ ] service interaction diagram
- [ ] authentication flow diagram
- [ ] token lifecycle diagram
- [ ] account deletion flow diagram
- [ ] future device/MQTT flow diagram

### 7.3 Architecture page content
For each architecture page:
- [ ] explain purpose of the diagram
- [ ] explain actors/components
- [ ] explain key flows
- [ ] explain assumptions
- [ ] explain boundaries and responsibilities

---

## 8. Future MQTT / AWS IoT Documentation Preparation

### 8.1 Create room in the structure now
- [x] Reserve a future `src/content/docs/services/iot/` or similar section
- [ ] Reserve a future `src/content/docs/reference/mqtt-topic-conventions.md`
- [ ] Reserve a future `src/content/docs/guides/connect-device.md`

### 8.2 Future IoT docs should likely include
- [ ] service overview
- [ ] device onboarding
- [ ] MQTT topic reference
- [ ] payload schemas
- [ ] connection/authentication model
- [ ] QoS and retain behavior
- [ ] publish/subscribe examples
- [ ] troubleshooting and reconnect guidance

### 8.3 Shared protocol reference
- [ ] Decide how protocol docs will be separated from service docs
- [ ] Decide whether MQTT topics live under service docs or shared reference docs
- [ ] Decide how payload examples will be formatted consistently

---

## 9. Shared Reference Content

Create shared reference pages for cross-cutting conventions.

### Suggested pages
- [x] `src/content/docs/reference/glossary.md`
- [x] `src/content/docs/reference/error-handling.md`
- [x] `src/content/docs/reference/status-codes.md`
- [x] `src/content/docs/reference/timestamps-and-timezones.md`
- [x] `src/content/docs/reference/naming-conventions.md`
- [x] `src/content/docs/reference/auth-conventions.md`
- [ ] `src/content/docs/reference/mqtt-topic-conventions.md` (future)

### Reference content should include
- [x] common terminology
- [x] shared status code meanings
- [x] timestamp format conventions
- [x] identifier conventions
- [x] auth header conventions
- [x] retry guidance where shared across services

---

## 10. Guides to Add Early

### Authentication-related guides
- [x] Sign in an existing user
- [x] Register a new user
- [x] Handle token refresh in a frontend app
- [x] Change a phone number
- [x] Delete an account safely
- [x] Handle auth errors in the client

### Architecture-related guides
- [ ] How to read the system architecture docs
- [x] How services interact at a high level

### Future IoT-related guides
- [ ] Connect a device
- [ ] Subscribe to telemetry
- [ ] Publish commands
- [ ] Handle reconnects and session recovery

---

## 11. Content Migration Execution Plan

### Phase 1: Foundation
- [x] finalize repo structure
- [x] initialize docs framework
- [x] configure navigation
- [ ] configure branding
- [ ] configure deployment

### Phase 2: Authentication migration
- [x] migrate auth overview
- [x] migrate auth flows
- [x] migrate token docs
- [x] migrate API reference (auth endpoints — complete)
- [x] migrate user endpoints
- [x] migrate session endpoints
- [x] migrate account deletion docs
- [x] migrate error reference
- [x] add integration guide

### Phase 3: Architecture docs
- [x] create architecture landing page
- [x] add system overview page
- [x] add auth architecture page
- [ ] add first diagrams
- [ ] add explanatory markdown around diagrams

### Phase 4: Polish
- [ ] improve page titles
- [ ] improve cross-linking
- [ ] improve callouts and examples
- [ ] improve consistency
- [ ] improve searchability
- [ ] improve visual polish

### Phase 5: Future expansion
- [ ] add IoT docs
- [ ] add more services
- [ ] add shared guides
- [ ] add richer examples
- [ ] add changelog/versioning strategy if needed

---

## 12. Deployment Tasks

### Cloudflare Pages
- [ ] connect the `documentation` repo to Cloudflare Pages
- [ ] configure build command
- [ ] configure output directory
- [ ] verify preview deployments
- [ ] verify production deployment

### Custom domain
- [ ] connect `docs.eduxal.com`
- [ ] configure DNS
- [ ] verify HTTPS
- [ ] verify redirects if needed

### Production checks
- [ ] verify home page loads correctly
- [ ] verify navigation works
- [ ] verify internal links work
- [ ] verify images/diagrams load
- [ ] verify mobile responsiveness
- [ ] verify search works
- [ ] verify dark mode if enabled

---

## 13. Documentation Quality Review Checklist

Before considering the Authentication docs “ready”:

### Accuracy
- [ ] endpoint behavior matches implementation
- [ ] status codes match implementation
- [ ] token TTLs match implementation
- [ ] verification code TTLs match implementation
- [ ] resend cooldowns match implementation
- [ ] account deletion flow matches implementation

### Public safety
- [ ] no database/storage leakage
- [ ] no framework/runtime leakage
- [ ] no internal-only implementation details
- [ ] no accidental secrets or internal URLs
- [ ] no internal enum names unless intentionally public

### Developer usefulness
- [ ] examples are copyable
- [ ] flows are understandable
- [ ] errors are actionable
- [ ] frontend guidance is practical
- [ ] navigation is intuitive

### Consistency
- [ ] headings are consistent
- [ ] endpoint formatting is consistent
- [ ] placeholders are consistent
- [ ] terminology is consistent
- [ ] notes/callouts are consistent

---

## 14. Nice-to-Have Enhancements

### Richer docs features
- [ ] Mermaid diagrams
- [ ] tabs for multiple example formats
- [ ] reusable custom components
- [ ] endpoint cards
- [ ] protocol badges
- [ ] architecture callouts
- [ ] changelog page
- [ ] release notes page

### Example formats to support later
- [ ] curl
- [ ] JavaScript / TypeScript
- [ ] frontend fetch examples
- [ ] MQTT publish/subscribe examples
- [ ] device-side examples where relevant

---

## 15. Immediate Next Tasks

These are the best next actions to execute first in the `documentation` repo:

- [x] initialize Astro + Starlight
- [x] wire the current markdown structure into the docs navigation
- [x] create the home page as the default route
- [x] create the architecture landing page
- [x] create the Authentication service landing page
- [x] migrate the current auth docs into markdown pages
- [x] split Authentication docs into smaller focused pages
- [x] add the account deletion flow docs
- [ ] add the first architecture diagram exports
- [ ] connect the repo to Cloudflare Pages
- [ ] configure `docs.eduxal.com`

---

## 16. Suggested Navigation Model

This is the recommended initial navigation model:

- [x] Home
- [x] Architecture
  - [x] Overview
  - [x] System Overview
  - [x] Authentication Architecture
- [x] Services
  - [x] Authentication
    - [x] Overview
    - [x] Authentication Flows
    - [x] Token Lifecycle
    - [x] API Reference
    - [x] User Endpoints
    - [x] Session Endpoints
    - [x] Account Deletion
    - [x] Error Reference
    - [x] Integration Guide
- [x] Reference
  - [x] Glossary
  - [x] Status Codes
  - [x] Auth Conventions
- [x] Guides

---

## 17. Final Principle

The documentation site should be treated as a real product.

That means:
- [ ] clear structure
- [ ] good UX
- [ ] accurate content
- [ ] public-safe wording
- [ ] maintainable source files
- [ ] room to grow across services and protocols

The Authentication docs are the first milestone, not the final shape of the site.