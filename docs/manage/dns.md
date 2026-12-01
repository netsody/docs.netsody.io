---
title: DNS
description: Configure custom DNS records and choose the name servers your nodes use.
---

# DNS

Netsody runs a local DNS resolver on every node with DNS integration enabled. This gives you one place to control name resolution across your network: create the names your services use and decide which DNS servers answer queries for internal and public domains.

- **Zones** let you create custom DNS records. Give internal services memorable names, or point an existing name at your own service instead of using the answer from another DNS server. The local resolver answers from your records and covers the zone's entire domain and subdomains.
- **Name servers** let you choose which DNS servers handle queries. Keep selected domains on a private DNS server reachable through Netsody, or choose the resolver your nodes should use for other lookups.

Groups scope both zones and name servers. An entry with no groups applies to every member. Otherwise, it applies to nodes that belong to at least one of its groups. This is a membership filter, not a policy that grants network access.

## Split DNS and catch-all name servers

A name server with one or more domains provides split DNS. Only queries for those domains are forwarded to it. Other queries continue through the resolution paths derived from the host and the rest of the network configuration.

A name server without domains is a catch-all. Declaring the root domain `.` has the same effect. It becomes the default resolver of every node to which the entry applies and replaces the upstream resolvers that the agent would otherwise derive from the host.

On Linux, the agent registers the `~.` routing domain and enables the default DNS route on the Netsody link. Other platforms use their native DNS configuration mechanisms. Consequently, a catch-all with no groups changes name resolution for every member, not only name resolution within the Netsody network.

## Public resolvers and DNSBLs

A catch-all that points to a public resolver can break DNS blocklist (DNSBL) checks on mail servers. The DNSBL provider sees the public resolver's address rather than the mail server's address.

Spamhaus refuses queries from public resolvers such as shared public DoH services. Its public mirrors return `127.255.255.254` to report an open-resolver query error. This is not a listing response, but mail servers such as Postfix treat it as a listing and can reject inbound mail with an error such as:

```text
554 5.7.1 ... Error: open resolver
```

The rejected sender need not be listed in the DNSBL. Split-horizon DNS and other services whose answers depend on the resolver's identity or network location can also return different answers or fail when a catch-all replaces the host's resolver.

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

## Scope and disable DNS integration

The network's DNS settings can disable DNS integration for every member or only for members of selected groups. The agent's local `[dns] disabled` setting overrides both the network-wide setting and the group-level setting in either direction.

See [Networks](./networks.md#hostnames-and-dns) for the network settings and [Agent Configuration](../reference/agent-configuration.mdx#dns) for the local override. Disabling DNS integration also disables the network's zones, name servers, and Netsody hostname resolution on the affected node.
