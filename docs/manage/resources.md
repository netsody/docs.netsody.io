---
title: Resources
description: Manage access to private resources, services, and remote networks.
---

# Resources

Resources allow Netsody nodes to reach private systems through a gateway node. Use them when the target system cannot run the Netsody agent itself, or when you need access to a subnet, address, or private service behind a Netsody node.

<figure>
  <img src="/img/resources-list.jpeg" alt="Netsody controller Resources page showing destinations, gateways, groups, and resource types" />
  <figcaption>The Resources view lists each destination, the gateway node that forwards traffic, the groups used for access policies, and the resource type.</figcaption>
</figure>

Resource enforcement is decentralized. The sending node and the gateway apply the access rules locally.

## Resource design

Resources can describe:

- A single IPv4 address.
- An IPv4 subnet.
- A single domain name.
- A leading-wildcard domain name, such as `*.example.internal`.

For IPv4 addresses and subnets, access is routed through the selected gateway node.

For domain and wildcard domain resources, DNS queries for the resource are forwarded to the gateway. The DNS response is then used to set up IP routing, so IP communication with the resolved addresses goes through the gateway unless the answer is filtered as described under [Domain resources and DNS](#domain-resources-and-dns).

When designing resources:

- Use the narrowest destination CIDR that matches the resource.
- Prefer an individual IPv4 address or domain pattern when the service does not require a whole subnet.
- Avoid overlapping resources where possible.
- Limit resource usage to the groups that need access.
- Prefer installing the Netsody agent directly on a target device when that is simpler and available.
- Keep virtual machine, container, and other resource destinations in a separate range from every Netsody overlay used by the agent.

Each resource defines:

- The destination that should be reachable.
- The gateway node that forwards traffic.
- The groups attached to the resource. These both distribute the route to nodes in those groups and make the resource addressable as a policy destination under each group name.

Resources require explicit policies. A node does not gain access only because it shares a group with a resource.

## Overlay address boundaries

An overlay CIDR is reserved for node addresses. A numeric resource destination must not lie wholly inside that CIDR, even when some or all of the affected addresses have not been assigned to nodes. Node addresses are not interchangeable with virtual-machine, container, or other external resource destinations.

Use a separate, non-overlay range for those external systems and make sure the selected gateway can reach it. Netsody does not automatically migrate an existing resource to another destination. To publish a service on a node through the public reverse proxy, use a [direct node backend](./service-exposures.md#backend-types) instead of a resource targeting the node's overlay address.

### Numeric destinations

A numeric destination is a bare IP address or a CIDR. A bare address is treated as a host prefix, such as `/32` for IPv4, when Netsody checks containment.

For example, with overlay CIDR `10.0.0.0/24`:

| Resource destination | Result | Reason |
| --- | --- | --- |
| `10.0.0.42` | Rejected | Wholly contained, even if this address is unassigned. |
| `10.0.0.42/32` | Rejected | The same host range written explicitly. |
| `10.0.0.128/25` | Rejected | A subnet wholly contained in the overlay. |
| `10.0.0.0/24` | Rejected | Equality with the overlay also counts as containment. |
| `192.168.50.0/24` | Valid | Disjoint from the overlay. |
| `10.0.0.0/16` | Valid | A supernet that wholly contains the overlay. |
| `0.0.0.0/0` | Valid | The default-route supernet, used for exit-node configurations. |

Two CIDRs in the same address family are either disjoint or one wholly contains the other. There is no additional partial-overlap case. The rule is therefore not "any overlap is prohibited": disjoint destinations and supernets remain valid.

In particular, `0.0.0.0/0` remains valid for an exit node. It can route traffic for otherwise external destinations through the selected gateway, subject to the resource's policies and the node's routing configuration. The default route does not permit selecting an overlay address as a [service-exposure backend](./service-exposures.md#overlay-boundary-for-resource-backends).

The same containment rule applies to every numeric address family supported by the component. It does not add IPv6 dataplane support where that support is otherwise absent.

### Controller validation and stored problems

Creating, editing, or re-enabling a resource with a wholly overlay-contained numeric destination is rejected. Changing the network's overlay CIDR is also rejected if the change would make an existing numeric resource wholly contained. Node joins and node IP assignment changes do not change this containment rule.

An enabled stored resource that violates the boundary remains visible with the configuration problem `resource_inside_overlay`, but it is not delivered to nodes. Only the offending resource is omitted. Healthy resources and the rest of the network configuration remain effective.

A disabled stored resource does not gain an active problem solely because its destination is invalid. Re-enabling it validates the destination again.

To remediate a stored problem:

1. Correct the destination to a disjoint range or a supernet of the overlay, or
2. Disable the resource, or
3. Delete the resource.

The controller does not rewrite, migrate, or automatically delete the stored destination. Disabling and deleting remain available even when the resource is invalid. For diagnosis steps, see [Troubleshooting](../help/troubleshooting.md#resource-is-unreachable).

### Domain resources and DNS

Domain destinations remain supported. The controller does not resolve a domain to predict whether a future DNS answer might be inside an overlay, and a DNS answer alone does not create the static `resource_inside_overlay` problem. Answers can change over time and depend on the gateway's resolver.

The agent instead filters resolved addresses when it derives resource state:

- Every returned A record is checked against all locally active overlay CIDRs on that agent.
- An overlay answer creates no resource-specific route, ACL permit, or gateway forwarding. Previously learned dynamic resource state for that answer is removed.
- If an answer contains both overlay and external addresses, only the external addresses are used for resource-derived state.
- A later external answer can make the resource effective again without a configuration edit.

The DNS response returned to the querying client is not rewritten. If an answer contains a node's overlay IP, subsequent direct traffic to that address follows normal node routes and node policies, not the resource gateway or resource policy.

### Multiple networks on one agent

The agent checks numeric resources against every locally active overlay, not just the overlay of the network that owns each resource. This local check protects agents participating in multiple networks without requiring the controller to know every network joined by every agent.

For example, a resource for `10.20.0.0/24` can be valid in a network whose overlay is `10.0.0.0/24`. If that agent joins another active network with overlay `10.20.0.0/16`, the resource becomes wholly contained in the second overlay and is dropped locally on that agent. The controller does not add a cross-network stored problem, and agents that have not joined the second network are unaffected by this membership change.

Only the offending resource is dropped. The remaining resources and network configurations are still applied. Leaving the conflicting network or receiving a corrected resource configuration can make the resource effective again.

### P2P exclusions and policy merging

P2P exclusions are separate physical-underlay rules. They are not resources and are not subject to this overlay-containment restriction.

This destination boundary is also independent of the agent's Allow/Deny merge behavior. It does not replace the separate bugfix and regression coverage for that behavior.

## Implementation details

The agent includes a gateway component for IPv4 resources. On Linux, it probes for native nftables support for access filtering, NAT, and forwarding. It falls back to iptables and then to a userspace implementation where necessary. Other platforms use the userspace implementation for IPv4 TCP, UDP, and ICMP forwarding.

Before creating a resource, verify that the gateway can reach the destination locally.

## Troubleshooting

If resource traffic does not work, check:

- The gateway node is connected to the Netsody network.
- The gateway can reach the target destination outside Netsody.
- A policy allows the source group to use the resource.
- The destination is disjoint from the overlay or is a supernet, rather than wholly overlay-contained.
- No enabled stored resource has the `resource_inside_overlay` configuration problem.
- Another locally active overlay does not contain the destination.
- For a domain resource, at least one current external DNS answer is usable for resource state.
- The destination does not create another local or Netsody network route conflict.

See [Troubleshooting](../help/troubleshooting.md#resource-is-unreachable) for remediation and DNS recovery details. For public reverse-proxy backends, see [Service Exposures](./service-exposures.md).
