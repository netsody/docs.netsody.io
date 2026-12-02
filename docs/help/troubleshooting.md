---
title: Troubleshooting
description: First checks for Netsody connectivity and setup issues.
---

# Troubleshooting

Start with the controller, then verify the local agent state.

## Device does not appear connected

Check:

- The agent is installed and running.
- The device identity shown by the local UI or `netsody status` matches the device in the controller.
- The device is assigned to the expected network.
- The device has network connectivity to the controller.

## Devices cannot reach each other

Check:

- Both devices are connected to the same Netsody network.
- A policy allows communication between their groups.
- Their Netsody IP addresses are in the expected network range.
- No local firewall blocks the traffic on either device.
- The Netsody subnet does not overlap with a local LAN subnet.

## Resource is unreachable

Check:

- The gateway device is online.
- The gateway can reach the target subnet locally.
- Linux IP forwarding and NAT are enabled on the gateway.
- A resource exists for the destination.
- Access to the resource is allowed for the source group.
- The resource has no `resource_inside_overlay` configuration problem.
- The destination is not wholly contained in another locally active overlay on the affected agent.
- For a domain resource, at least one current answer is outside every locally active overlay.

### Check the numeric destination boundary

The complete overlay CIDR is reserved for nodes, including currently free or unassigned addresses. A numeric destination is invalid when its entire range is contained in the overlay. A bare address is treated as a host prefix.

With overlay `10.0.0.0/24`, use these distinctions:

| Destination | Result | Interpretation |
| --- | --- | --- |
| `10.0.0.42` or `10.0.0.42/32` | Invalid | Contained host address, even if unassigned. |
| `10.0.0.128/25` | Invalid | Contained subnet. |
| `10.0.0.0/24` | Invalid | CIDR equal to the overlay. |
| `192.168.50.0/24` | Valid | Disjoint destination. |
| `10.0.0.0/16` | Valid | Supernet containing the overlay. |
| `0.0.0.0/0` | Valid | Default-route supernet used for exit-node behavior. |

This is not a prohibition on every overlap. Supernets remain valid, including `0.0.0.0/0`. Keep external virtual-machine, container, and other resource destinations outside overlay ranges; node addresses remain reserved for nodes.

An enabled stored resource with `resource_inside_overlay` is not delivered to nodes. Other resources are still applied. Correct its destination, disable it, or delete it. Correcting an external destination generally means choosing a disjoint resource range. A supernet is appropriate only when its broader routing behavior, such as exit-node routing, is intended. Netsody does not migrate the destination automatically. A disabled invalid resource remains dormant, but its destination must be corrected before it can be re-enabled.

See [Numeric destinations](../manage/resources.md#numeric-destinations) and [stored problems](../manage/resources.md#controller-validation-and-stored-problems) for the complete boundary and controller behavior.

### Check multi-network and DNS behavior

An agent checks numeric and resolved domain-resource destinations against all locally active overlays. Joining another network can therefore make an existing resource inert only on that agent if the destination is wholly contained in the new overlay. Check recently joined networks and their CIDRs. Leaving the conflicting network or correcting the resource can restore it.

For a domain resource, mixed DNS answers use only external addresses for resource-derived routes, permissions, and forwarding. Overlay-only answers create no such resource state. The agent still returns the original DNS response to the client. Direct traffic to an overlay answer follows normal node routes and node policies instead of resource policy. A later external DNS answer can restore resource behavior without an edit, and this runtime filtering does not create a persistent `resource_inside_overlay` problem. See [Domain resources and DNS](../manage/resources.md#domain-resources-and-dns).

## Service exposure cannot reach its backend

Open the service exposure and check both its configuration problems and **Proxy Status**.

- `service_exposure_backend_inside_overlay` means an enabled stored numeric resource target is inside the exposure network's overlay. The exposure is not sent to the proxy. Correct the target, switch to a direct node backend when intentionally exposing a node, or disable or delete the exposure. Other exposures remain applicable.
- A numeric target beneath `0.0.0.0/0` or another supernet receives no exception. For example, target `10.0.0.42` is invalid in overlay `10.0.0.0/24` even though the default-route resource itself is valid.
- A current proxy independently rejects an overlay-contained numeric target and reports a per-exposure `error` with a cause. Correct the target rather than waiting for the status to change from `pending`.
- If the proxy reports that `network_cidr` is missing, the controller is older than the proxy contract requires. The current proxy fails closed for resource-backed exposures in this pairing. Upgrade to compatible controller and proxy releases, with the compatible controller upgraded before the proxy. Direct node backends are unaffected by the missing field.

For a domain resource backend, the proxy discards every resolved address inside the exposure's own overlay and uses the first external candidate. If all candidates are overlay addresses, it dials nothing and returns a prompt backend-resolution failure. Change the backend DNS answer so it includes an external address, or select an appropriate external target. The exposure can recover when DNS changes without an exposure edit. This runtime failure does not create a persistent static configuration problem or proxy configuration error.

An older proxy does not provide this dynamic DNS-candidate protection. Review [Controller and proxy rollout](../manage/service-exposures.md#controller-and-proxy-rollout) and [Domain backend targets at runtime](../manage/service-exposures.md#domain-backend-targets-at-runtime) for the compatibility and recovery behavior.

## Public resolvers as name servers and DNSBL open-resolver errors

Using a public resolver as a catch-all name server can cause DNS blocklist (DNSBL) lookups to fail with an `open resolver` error. The DNSBL provider sees the public resolver's address rather than the mail server's address.

Spamhaus refuses queries from shared public DNS services, including public DoH resolvers. Its public mirrors return `127.255.255.254` to report this query error. This is not a listing response, but mail servers such as Postfix treat it as a listing and can reject inbound mail with an error such as:

```text
554 5.7.1 ... Error: open resolver
```

The rejected sender need not be listed in the DNSBL. Split-horizon DNS and other services whose answers depend on the resolver's identity or network location can also return different answers or fail when a catch-all replaces the host's resolver. See [DNS](../manage/dns.md#split-dns-and-catch-all-name-servers) for more about catch-all name servers.

### Diagnose a DNSBL failure

On Linux, inspect the effective DNS configuration:

```bash
resolvectl status
```

Check whether the Netsody link has the `~.` routing domain and `DefaultRoute=yes`. Then run Spamhaus's test lookup through the system resolver:

```bash
dig +short 2.0.0.127.zen.spamhaus.org
```

Interpret the returned addresses as follows:

| Response | Meaning |
| --- | --- |
| `127.255.255.254` | Spamhaus received the query through a public or open resolver. This is an error, not a listing. |
| `127.0.0.2`, `127.0.0.4`, or `127.0.0.10` | Expected listing responses for this test query. A successful test can return more than one of them. |

See the [Spamhaus return-code guidance](https://www.spamhaus.org/resource-hub/dnsbl/spamhaus-dnsbl-return-codes-technical-update) for the distinction between reputation responses and query errors.

### Fix DNSBL resolution

Use one of these approaches:

1. **Exclude the mail server from the catch-all.** Scope the catch-all to groups that do not contain the mail server. An empty group list applies the entry to every member.
2. **Add split name servers for the DNSBL domains.** Keep the catch-all, but add name server entries for `zen.spamhaus.org`, `dbl.spamhaus.org`, `dul.dnsbl.sorbs.net`, and each other DNSBL domain the mail server queries. Point these entries at a resolver whose queries originate from an attributable public address, and scope them to the mail server's group. The split entries direct these queries away from the public catch-all resolver.
3. **Use Spamhaus DQS with a key.** Configure the [Spamhaus Data Query Service](https://www.spamhaus.com/data-access/free-data-query-service) according to the provider's instructions instead of using its public mirrors through a public resolver.

## Local diagnostics

Use `netsody status` to inspect the local agent state and retrieve the device public key. Use `netsody status -v` for technical details, including effective direct-connection exclusions and the network and gateway involved in a route conflict.

The CLI reaches the agent through its Unix socket or Windows named pipe, using operating-system caller identity rather than a bearer token. Pass an explicit endpoint with the global option when required, for example `netsody --daemon-socket /run/netsody/agent.sock status`.

Login, network membership changes, updates, and support-bundle operations require root on Linux and macOS or an elevated caller on Windows. A privilege error is resolved by running the command with `sudo` or from an elevated prompt, not by supplying an API token.

On desktop systems, the local Netsody UI can also show whether the agent is connected and which networks are active.

## Support bundles

Create a bundle while reproducing the problem:

```bash
sudo netsody bundle create --comment "Unable to reach the resource"
```

The default capture lasts one minute. Use `--duration <DURATION>` to change it, or `--output <DIR>` to keep a copy in another directory. Upload the newest bundle with:

```bash
sudo netsody bundle upload
```

Quote the returned bundle ID when contacting support. Uploads go only to the built-in Netsody support service; there is no option to supply another upload URL.

## Support

If the issue persists, contact the Netsody team through:

- [Discord](https://netsody.io/discord)
- [Mastodon](https://mastodon.world/@netsody)
- [Email](mailto:info@netsody.io)
