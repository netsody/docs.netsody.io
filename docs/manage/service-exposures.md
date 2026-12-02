---
title: Service Exposures
description: Publish selected internal services through the Netsody reverse proxy.
---

# Service Exposures

Service exposures publish selected internal HTTP, TLS, or TCP services through the Netsody reverse proxy, making them available outside Netsody. Each exposure selects either a node backend or a concrete target inside a resource, plus the backend port.

The resource destination boundary described in [Resources](./resources.md#overlay-address-boundaries) applies to resource-backed exposures as well. Direct node backends and domain-resource use cases remain supported.

## Backend types

| Backend | Use | Overlay behavior |
| --- | --- | --- |
| Direct node | Intentionally expose a service on a Netsody node. | The proxy connects to the selected node. No numeric resource target is involved. |
| Resource with numeric target | Expose an IP address inside a numeric resource through its gateway. | The target must be outside the exposure network's overlay CIDR, even when the resource is a supernet. |
| Resource with domain target | Expose a matching DNS name inside an exact or wildcard domain resource. | Domain targets remain supported. The proxy filters resolved overlay candidates at connection time. |

Use a direct node backend when the intended backend is a node. Do not use a resource supernet as an indirect way to expose that node's overlay address.

For a resource backend, the target must also satisfy the selected resource's existing matching rule. For example, a numeric target must lie inside the selected numeric resource CIDR, and a domain target must match the selected domain resource.

## Overlay boundary for resource backends

A numeric backend target must be outside the exposure network's overlay CIDR. The resource being a valid supernet does not change this requirement.

For example, with overlay CIDR `10.0.0.0/24`:

- Resource destination `0.0.0.0/0` is valid.
- Numeric backend target `10.0.0.42` inside that resource is rejected because it lies in the overlay.
- A direct node backend is the appropriate choice when `10.0.0.42` is the intended node.
- A numeric resource target for an external system must use an address outside `10.0.0.0/24` and inside the selected resource.

Creating, editing, or re-enabling an exposure with an overlay-contained numeric target is rejected. Changing the overlay CIDR is also rejected if it would make an existing numeric target overlay-contained.

### Stored problems and proxy status

An enabled stored exposure that violates the boundary remains visible with the configuration problem `service_exposure_backend_inside_overlay`, but it is not sent to the proxy. Other valid exposures continue to be delivered and applied.

To remediate the stored problem:

1. Correct the numeric target to an address outside the overlay and inside the selected resource, or switch to a direct node backend when exposing a node is intentional.
2. Alternatively, disable the exposure.
3. Alternatively, delete the exposure.

A disabled stored exposure does not gain an active problem solely because its target is invalid. Re-enabling it validates the target again. Netsody does not automatically rewrite or migrate the target.

A current proxy also checks the numeric target against `network_cidr` before applying listeners. It skips only the offending exposure, reports an `error` status with a cause for that exposure, and continues applying valid exposures. The exposure does not remain indefinitely `pending` because of this rejection.

## Domain backend targets at runtime

The controller does not resolve a domain target to assign a static overlay-containment problem. Instead, the proxy resolves the domain through the existing gateway-mediated path and checks the returned A records against the exposure's own `network_cidr` before dialing:

- Every overlay candidate is discarded.
- The proxy selects the first external candidate.
- A mixed answer therefore never causes the proxy to dial an overlay candidate.
- If every candidate is inside the overlay, the proxy establishes no connection and returns a prompt backend-resolution failure. For HTTP exposures, the request receives the existing backend error response instead of waiting for a connection timeout.

This is DNS candidate filtering, not a new general TCP retry or failover policy for external addresses. The proxy checks only the exposure's own network CIDR. It does not share the agent's multi-network operating-system routing view.

A runtime resolution failure does not create a persistent `service_exposure_backend_inside_overlay` problem or a persistent proxy configuration error. When DNS later returns an external candidate, the exposure can recover without a configuration edit. See [Troubleshooting](../help/troubleshooting.md#service-exposure-cannot-reach-its-backend) if a domain-backed service remains unavailable.

## Controller and proxy rollout

Use compatible controller and proxy releases that support the overlay-backend boundary. The controller supplies `network_cidr` for each service in the full proxy snapshot. The proxy requires this field to enforce the boundary for resource-backed exposures.

For a resource-backed rollout, upgrade the compatible controller before upgrading the proxy:

1. Upgrade the controller to a release that supplies `network_cidr` and validates resource-backed targets. An older proxy can continue with its existing behavior, but it does not provide the new dynamic DNS-candidate protection.
2. Upgrade the proxy to a compatible release that performs static and dynamic overlay checks.
3. Review service-exposure configuration problems and proxy status. Correct any reported target or compatibility errors.

A current proxy paired with an older controller that omits `network_cidr` **fails closed for resource-backed exposures**. It reports an explicit compatibility error instead of silently weakening the boundary. Direct node backends are unaffected by the missing field. Do not put the new proxy in front of an older controller when resource-backed exposures must remain available.

Older proxies do not provide the new dynamic protection, even when the controller already supplies `network_cidr`. Keep the controller and proxy on compatible supported releases rather than relying on an older proxy for this boundary.

Consult the corresponding controller and proxy release notes for concrete release numbers and the supported pairing.
