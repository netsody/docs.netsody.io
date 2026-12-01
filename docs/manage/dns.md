---
title: DNS
description: Configure custom DNS records and choose the name servers your nodes use.
---

# DNS

Netsody runs a local DNS resolver on every node with DNS integration enabled. This gives you one place to control name resolution across your network: create the names your services use and decide which DNS servers answer queries for internal and public domains.

- **Zones** let you create custom DNS records. Give internal services memorable names, or point an existing name at your own service instead of using the answer from another DNS server. The local resolver answers from your records and covers the zone's entire domain and subdomains.
- **Name servers** let you choose which DNS servers handle queries. Keep selected domains on a private DNS server reachable through Netsody, or choose the resolver your nodes should use for other lookups.

<figure>
  <img src="/img/dns-zones-list.jpeg" alt="Netsody controller DNS Zones view showing an internal service zone, an Engineering lab zone, and a public GitLab name resolved through the overlay" />
  <figcaption>Create zones for internal services, restrict a zone to selected groups, or point an existing public name at a service inside your Netsody network.</figcaption>
</figure>

<figure>
  <img src="/img/dns-name-servers-list.jpeg" alt="Netsody controller Name Servers view showing a private Active Directory resolver and a Quad9 DoH resolver for all domains" />
  <figcaption>Send selected domains to your own resolver and handle everything else with the upstream DNS service of your choice.</figcaption>
</figure>

Groups scope both zones and name servers. An entry with no groups applies to every member. Otherwise, it applies to nodes that belong to at least one of its groups. This is a membership filter, not a policy that grants network access.

## Split DNS and catch-all name servers

**Split DNS:** A name server with domains handles only queries for those domains. Everything else keeps using the normal resolution paths.

**Catch-all:** A name server without domains becomes the default resolver for every node it applies to. Declaring the root domain `.` has the same effect. Netsody uses it instead of the upstream resolvers derived from the host.

On Linux, this registers the `~.` routing domain and enables the default DNS route on the Netsody link. Other platforms use their native DNS settings.

Without a group filter, the catch-all applies to every member and changes name resolution across the entire network.

For help with mail servers and other resolver-dependent services, see [Troubleshooting](../help/troubleshooting.md#public-resolvers-as-name-servers-and-dnsbl-open-resolver-errors).

## Scope and disable DNS integration

The network's DNS settings can disable DNS integration for every member or only for members of selected groups. The agent's local `[dns] disabled` setting overrides both the network-wide setting and the group-level setting in either direction.

See [Networks](./networks.md#hostnames-and-dns) for the network settings and [Agent Configuration](../reference/agent-configuration.mdx#dns) for the local override. Disabling DNS integration also disables the network's zones, name servers, and Netsody hostname resolution on the affected node.
