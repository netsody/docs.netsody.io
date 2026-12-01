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

Configuring the mail server to ignore `127.255.255.0/24` can let mail through, but it disables the affected DNSBL check rather than fixing name resolution.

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
