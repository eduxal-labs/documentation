---
title: IoT & Device Services
description: Documentation for Eduxal IoT and MQTT/AWS IoT device integrations (coming soon).
---

This section is reserved for the upcoming IoT and device integration documentation for the Eduxal platform. When complete, it will cover everything needed to connect physical devices and embedded clients to Eduxal services using MQTT and AWS IoT Core.

:::caution[Under Development]
This section is not yet available. The IoT and device services documentation is actively being written. Check back for updates, or watch the repository for progress.
:::

---

## Introduction

The Eduxal platform is expanding to support IoT and device integrations via **MQTT** and **AWS IoT Core**. This will allow physical devices — such as access control hardware, attendance terminals, and other embedded clients — to communicate with Eduxal services in real time using a lightweight, publish/subscribe messaging model.

This section will serve as the complete reference for anyone building or maintaining device integrations with the Eduxal platform.

---

## Planned Coverage

The following topics will be documented in this section:

- **Service overview and device onboarding** — How IoT devices are registered and provisioned within the Eduxal platform, including certificate issuance and thing registration in AWS IoT Core.
- **MQTT topic reference** — The full set of MQTT topics that devices publish to and subscribe from, including topic structure, naming conventions, and permission boundaries.
- **Payload schemas** — JSON payload schemas for all messages exchanged over MQTT, with field descriptions and example values.
- **Device connection and authentication model** — How devices authenticate with AWS IoT Core, including mutual TLS (mTLS), X.509 certificates, and IoT policies.
- **QoS and retain behavior** — Quality of Service levels supported per topic, retain flag usage, and implications for message delivery guarantees.
- **Publish/subscribe examples** — End-to-end code examples showing how a device connects, subscribes to control topics, and publishes telemetry or event data.
- **Troubleshooting and reconnect guidance** — Common connection failures, diagnostic approaches, and recommended reconnect strategies including exponential backoff.

---

## Related Documentation

While this section is being developed, the following pages provide relevant context:

- [Authentication Service](../authentication/index.md) — IoT devices that interact with Eduxal platform APIs will need to authenticate. Review the authentication service documentation to understand token types, bearer token conventions, and how identity is established.
- [Architecture Overview](../../architecture/index.md) — High-level system design documentation for the Eduxal platform, including service boundaries and integration patterns.

---

## Status

:::note[Coming Soon]
This section is under active development. No MQTT or AWS IoT Core endpoints, topic structures, or payload schemas are published yet. Do not rely on any information in this section for production integrations until the documentation is marked stable.
:::